import { expect, test, type Page } from "@playwright/test";

const PASSWORD = "rahasia-uji-123";
let account: { email: string; password: string } | null = null;

test.afterEach(async ({ page }) => {
  if (account) {
    await page.request.delete("/api/account", {
      data: { password: account.password },
    });
    account = null;
  }
});

async function signUp(page: Page) {
  const email = `uji-diary-${Date.now()}@example.com`;
  const response = await page.request.post("/api/auth/sign-up/email", {
    data: { name: "Raka Diary", email, password: PASSWORD },
  });
  expect(response.ok()).toBe(true);
  account = { email, password: PASSWORD };
}

test("catat makanan kustom sampai muncul di beranda", async ({ page }) => {
  await signUp(page);

  await page.goto("/tujuan");
  await page.getByRole("button", { name: "Lanjut" }).click();
  await page
    .getByLabel(/Saya setuju data kesehatan/, { exact: false })
    .check();
  await page.getByRole("button", { name: "Lanjut" }).click();

  await expect(page).toHaveURL(/\/data\?goal=lose$/, { timeout: 15_000 });
  await page.getByLabel("Tanggal lahir", { exact: true }).fill("2001-01-01");
  await page.getByLabel("Tinggi (cm)", { exact: true }).fill("170");
  await page.getByLabel("Berat (kg)", { exact: true }).fill("70");
  await page.getByRole("button", { name: "Hitung targetku" }).click();

  await expect(page).toHaveURL(/\/target$/, { timeout: 20_000 });
  await page.getByRole("link", { name: "Lanjut" }).click();
  await expect(page).toHaveURL(/\/beranda$/);

  await page.getByRole("link", { name: "Tambah Sarapan" }).click();
  await expect(page).toHaveURL(/\/tambah\?meal=breakfast/);
  await page.getByRole("link", { name: "Buat makanan sendiri" }).click();

  await expect(page).toHaveURL(/\/makanan\/baru/);
  await page.getByLabel("Nama makanan", { exact: true }).fill("Bubur E2E PALSU");
  await page.getByLabel("Kalori / 100 g", { exact: true }).fill("100");
  await page.getByLabel("Protein (g)", { exact: true }).fill("2");
  await page.getByLabel("Lemak (g)", { exact: true }).fill("1");
  await page.getByLabel("Karbo (g)", { exact: true }).fill("20");
  await page.getByLabel("Nama porsi", { exact: true }).fill("1 mangkuk");
  await page.getByLabel("Gram", { exact: true }).fill("200");
  await page.getByRole("button", { name: "Simpan dan atur porsi" }).click();

  await expect(page).toHaveURL(/\/porsi\//, { timeout: 20_000 });
  await expect(
    page.getByRole("heading", { name: "Bubur E2E PALSU" }),
  ).toBeVisible();
  await expect(
    page.getByText("Sumber: data kamu sendiri, belum diverifikasi."),
  ).toBeVisible();

  await page.getByRole("button", { name: "Tambah ke sarapan" }).click();

  await expect(page).toHaveURL(/\/beranda$/, { timeout: 20_000 });
  await expect(page.getByText("Bubur E2E PALSU")).toBeVisible();

  const diary = await (await page.request.get("/api/diary")).json();
  expect(diary.totals.kcal).toBe(200);
  expect(diary.meals[0].items[0].nameSnapshot).toBe("Bubur E2E PALSU");

  await page.getByRole("link", { name: /mau makan apa/ }).click();
  await expect(page).toHaveURL(/\/saran/);
  await expect(
    page.getByRole("heading", { name: /Masih .* kkal/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Atur porsi" }).first(),
  ).toBeVisible();
  await page.getByRole("link", { name: "Kembali" }).click();
  await expect(page).toHaveURL(/\/beranda$/);

  await page
    .getByRole("navigation", { name: "Menu utama" })
    .getByRole("link", { name: "Gerak" })
    .click();
  await expect(page).toHaveURL(/\/gerak$/);
  await expect(
    page.getByRole("heading", { name: "Gerak 7 hari terakhir" }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "Catat Jalan cepat 5,6-6,3 km/jam 30 menit",
    })
    .click();
  await expect(
    page.getByRole("heading", { name: "Tercatat hari ini" }),
  ).toBeVisible();
  await expect
    .poll(async () => {
      const logs = await (
        await page.request.get("/api/activity-logs")
      ).json();
      return logs.logs[0]?.activityCode;
    })
    .toBe("17200");
  await page.getByRole("link", { name: "Kembali" }).click();
  await expect(page).toHaveURL(/\/beranda$/);

  await page
    .getByRole("navigation", { name: "Menu utama" })
    .getByRole("link", { name: "Progres" })
    .click();
  await expect(page).toHaveURL(/\/progres$/);
  await expect(
    page.getByRole("heading", { name: "Progresmu" }),
  ).toBeVisible();
  await page.getByLabel("Berat hari ini (kg)").fill("69.5");
  await page.getByRole("button", { name: "Catat berat hari ini" }).click();
  await expect
    .poll(async () => {
      const weights = await (
        await page.request.get("/api/weights")
      ).json();
      return weights.logs.at(-1)?.weightKg;
    })
    .toBe(69.5);
  await page.goto("/beranda");
  await expect(page).toHaveURL(/\/beranda$/);

  await page.getByRole("link", { name: "Pengingat" }).click();
  await expect(page).toHaveURL(/\/pengingat$/);
  await expect(
    page.getByRole("heading", { name: "Pengingat" }),
  ).toBeVisible();
  await page.getByLabel("Aktifkan Sarapan").check();
  await page.getByRole("button", { name: "Simpan jadwal" }).click();
  await expect
    .poll(async () => {
      const state = await (
        await page.request.get("/api/reminders")
      ).json();
      return state.reminders.find(
        (item: { kind: string }) => item.kind === "breakfast",
      )?.enabled;
    })
    .toBe(true);
  await expect(
    page.getByRole("link", { name: /Tambah sarapan ke Google Kalender/ }),
  ).toBeVisible();
  const calendar = await page.request.get("/api/reminders.ics");
  expect(await calendar.text()).toContain("Waktunya sarapan");
  await page.getByRole("link", { name: "Kembali" }).click();
  await expect(page).toHaveURL(/\/beranda$/);

  const foodId = diary.meals[0].items[0].foodId;
  await page.request.post("/api/diary", {
    data: {
      date: diary.date,
      mealType: "lunch",
      foodId,
      grams: 5000,
    },
  });
  await page.reload();
  await expect(page.getByText(/lewat sedikit/)).toBeVisible();
});
