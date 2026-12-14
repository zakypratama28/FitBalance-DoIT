import "dotenv/config";
import { eq } from "drizzle-orm";
import { logActivity } from "../src/lib/activity/store";
import { closeDb, getDb } from "../src/db";
import { foods, user } from "../src/db/schema";
import { grantConsent } from "../src/lib/consent";
import {
  addDaysIso,
  calculateAge,
  formatDateInTimeZone,
} from "../src/lib/date";
import { addDiaryItem, getOrCreateDailyTarget } from "../src/lib/diary/store";
import type { MealType } from "../src/lib/diary/types";
import { calcBmi } from "../src/lib/engine";
import { getAuth } from "../src/lib/auth";
import { saveProfile, saveScreening } from "../src/lib/profile/store";
import { saveReminders } from "../src/lib/reminder/store";
import { evaluateScreening } from "../src/lib/safety";
import { upsertWeight } from "../src/lib/weight/store";

async function main() {
const email = process.env.DEMO_EMAIL;
const password = process.env.DEMO_PASSWORD;
if (!email || !password) {
  throw new Error("Set DEMO_EMAIL dan DEMO_PASSWORD di .env");
}
if (password.length < 8) {
  throw new Error("DEMO_PASSWORD minimal 8 karakter");
}

const timezone = "Asia/Jakarta";
const today = formatDateInTimeZone(new Date(), timezone);
const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
const db = getDb();

await db.delete(user).where(eq(user.email, email));

const signUp = await getAuth().handler(
  new Request(`${baseURL}/api/auth/sign-up/email`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: baseURL,
    },
    body: JSON.stringify({ name: "Raka Demo", email, password }),
  }),
);

if (!signUp.ok) {
  throw new Error(`Gagal membuat akun demo: ${await signUp.text()}`);
}

const signed = (await signUp.json()) as { user: { id: string } };
const userId = signed.user.id;

await grantConsent(userId);
await saveProfile(userId, {
  birthDate: "2001-06-15",
  timezone,
  sex: "male",
  heightCm: 170,
  weightKg: 70,
  activityLevel: "light",
  goal: "lose",
  targetWeightKg: 67,
});

const screening = evaluateScreening({
  age: calculateAge("2001-06-15", timezone),
  bmi: calcBmi(70, 170),
  pregnantOrBreastfeeding: false,
  medicalCondition: false,
  scoffAnswers: [false, false, false, false, false],
});
await saveScreening(userId, screening);

const foodRows = await db.select().from(foods);
const foodId = (slug: string) => {
  const food = foodRows.find((row) => row.slug === slug);
  if (!food) throw new Error(`Makanan ${slug} belum diimpor`);
  return food.id;
};

const add = async (
  date: string,
  mealType: MealType,
  slug: string,
  grams: number,
) => {
  const item = await addDiaryItem({
    userId,
    date,
    mealType,
    foodId: foodId(slug),
    grams,
  });
  if (!item) throw new Error(`Gagal mencatat ${slug}`);
};

const plans: {
  offset: number;
  items: [MealType, string, number][];
}[] = [
  {
    offset: 0,
    items: [
      ["breakfast", "nasi-uduk", 250],
      ["breakfast", "telur-rebus", 50],
      ["lunch", "nasi-putih", 200],
      ["lunch", "ayam-goreng", 100],
      ["lunch", "sayur-bening", 250],
      ["snack", "pisang", 100],
      ["snack", "yogurt-tawar", 150],
      ["snack", "kacang-hijau", 150],
    ],
  },
  {
    offset: -1,
    items: [
      ["breakfast", "roti-tawar", 60],
      ["breakfast", "telur-rebus", 50],
      ["breakfast", "susu-uht", 250],
      ["lunch", "nasi-putih", 200],
      ["lunch", "ikan-panggang", 150],
      ["lunch", "buncis", 100],
      ["dinner", "soto-ayam", 300],
    ],
  },
  {
    offset: -2,
    items: [
      ["breakfast", "nasi-uduk", 250],
      ["lunch", "gado-gado", 300],
      ["snack", "pepaya", 100],
      ["dinner", "nasi-putih", 150],
      ["dinner", "tempe-mendoan", 100],
      ["dinner", "sayur-bening", 250],
    ],
  },
  {
    offset: -3,
    items: [
      ["breakfast", "pisang", 100],
      ["breakfast", "yogurt-tawar", 150],
      ["lunch", "nasi-goreng", 300],
      ["snack", "jeruk", 100],
      ["dinner", "soto-ayam", 300],
    ],
  },
  {
    offset: -4,
    items: [
      ["breakfast", "roti-tawar", 30],
      ["breakfast", "telur-rebus", 50],
      ["breakfast", "susu-uht", 250],
      ["lunch", "nasi-putih", 200],
      ["lunch", "ayam-goreng", 100],
      ["lunch", "brokoli", 100],
      ["snack", "apel", 100],
    ],
  },
];

for (const plan of plans) {
  const date = addDaysIso(today, plan.offset);
  await getOrCreateDailyTarget(userId, date);
  for (const [mealType, slug, grams] of plan.items) {
    await add(date, mealType, slug, grams);
  }
}

const weights = [72.4, 72.1, 71.8, 71.4, 71.0, 70.8, 70.5, 70.2];
for (let index = 0; index < weights.length; index += 1) {
  await upsertWeight(
    userId,
    addDaysIso(today, -7 * (weights.length - 1 - index)),
    weights[index],
  );
}

const recentWeights = [70.4, 70.3, 70.6, 70.3, 70.2];
for (let index = 0; index < recentWeights.length; index += 1) {
  await upsertWeight(
    userId,
    addDaysIso(today, -4 + index),
    recentWeights[index],
  );
}

await logActivity({
  userId,
  activityCode: "17200",
  date: today,
  minutes: 30,
  weightKg: 70,
});
await logActivity({
  userId,
  activityCode: "15030",
  date: addDaysIso(today, -1),
  minutes: 30,
  weightKg: 70,
});
await logActivity({
  userId,
  activityCode: "02054",
  date: addDaysIso(today, -3),
  minutes: 30,
  weightKg: 70,
});

await saveReminders(userId, timezone, [
  { kind: "breakfast", time: "07:00", enabled: true },
  { kind: "lunch", time: "12:00", enabled: false },
  { kind: "dinner", time: "18:30", enabled: false },
  { kind: "weigh_in", time: "06:30", enabled: false },
]);

console.log(`Demo siap: ${email} (password dari DEMO_PASSWORD)`);
console.log(`Tanggal demo: ${today}. Jalankan ulang untuk reset.`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => closeDb());

