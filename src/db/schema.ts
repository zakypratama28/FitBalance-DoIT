import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { MealType } from "@/lib/diary/types";
import type { ActivityLevel, Goal, Sex } from "@/lib/engine/types";
import type { ReminderKind } from "@/lib/reminder/reminder";
import type { SafetyFlag, SafetyStatus } from "@/lib/safety/types";

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("account_user_id_idx").on(table.userId),
    uniqueIndex("account_provider_account_idx").on(
      table.providerId,
      table.accountId,
    ),
  ],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

export const consents = pgTable(
  "consents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    version: text("version").notNull(),
    grantedAt: timestamp("granted_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (table) => [index("consents_user_type_idx").on(table.userId, table.type)],
);

export const profiles = pgTable("profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  birthDate: date("birth_date").notNull(),
  sex: text("sex").$type<Sex>().notNull(),
  heightCm: doublePrecision("height_cm").notNull(),
  weightKg: doublePrecision("weight_kg").notNull(),
  activityLevel: text("activity_level").$type<ActivityLevel>().notNull(),
  goal: text("goal").$type<Goal>().notNull(),
  targetWeightKg: doublePrecision("target_weight_kg"),
  timezone: text("timezone").notNull().default("Asia/Jakarta"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const safetyScreenings = pgTable(
  "safety_screenings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: text("status").$type<SafetyStatus>().notNull(),
    resultFlags: jsonb("result_flags").$type<SafetyFlag[]>().notNull(),
    scoffScore: integer("scoff_score").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("safety_screenings_user_created_idx").on(
      table.userId,
      table.createdAt,
    ),
  ],
);

export const foods = pgTable(
  "foods",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").unique(),
    name: text("name").notNull(),
    aliases: text("aliases").array().notNull(),
    kcal100g: doublePrecision("kcal_100g").notNull(),
    protein100g: doublePrecision("protein_100g").notNull(),
    fat100g: doublePrecision("fat_100g").notNull(),
    carb100g: doublePrecision("carb_100g").notNull(),
    fiber100g: doublePrecision("fiber_100g"),
    sugar100g: doublePrecision("sugar_100g"),
    sodiumMg100g: doublePrecision("sodium_mg_100g"),
    tags: text("tags").array().notNull(),
    source: text("source").notNull(),
    sourceRef: text("source_ref").notNull(),
    verified: boolean("verified").default(false).notNull(),
    ownerId: text("owner_id").references(() => user.id, {
      onDelete: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("foods_owner_id_idx").on(table.ownerId)],
);

export const foodPortions = pgTable(
  "food_portions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    foodId: uuid("food_id")
      .notNull()
      .references(() => foods.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    grams: doublePrecision("grams").notNull(),
  },
  (table) => [
    uniqueIndex("food_portions_food_label_idx").on(
      table.foodId,
      table.label,
    ),
  ],
);

export const foodLogs = pgTable(
  "food_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    mealType: text("meal_type").$type<MealType>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("food_logs_user_date_meal_idx").on(
      table.userId,
      table.date,
      table.mealType,
    ),
  ],
);

export const foodLogItems = pgTable(
  "food_log_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    logId: uuid("log_id")
      .notNull()
      .references(() => foodLogs.id, { onDelete: "cascade" }),
    foodId: uuid("food_id").references(() => foods.id, {
      onDelete: "set null",
    }),
    nameSnapshot: text("name_snapshot").notNull(),
    grams: doublePrecision("grams").notNull(),
    kcalSnapshot: doublePrecision("kcal_snapshot").notNull(),
    proteinSnapshot: doublePrecision("protein_snapshot").notNull(),
    fatSnapshot: doublePrecision("fat_snapshot").notNull(),
    carbSnapshot: doublePrecision("carb_snapshot").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("food_log_items_log_id_idx").on(table.logId)],
);

export const dailyTargets = pgTable(
  "daily_targets",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    kcal: integer("kcal").notNull(),
    proteinG: integer("protein_g").notNull(),
    fatG: integer("fat_g").notNull(),
    carbG: integer("carb_g").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.date] }),
  ],
);

export const activities = pgTable("activities", {
  code: text("code").primaryKey(),
  name: text("name").notNull(),
  met: doublePrecision("met").notNull(),
});

export const activityLogs = pgTable(
  "activity_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    activityCode: text("activity_code")
      .notNull()
      .references(() => activities.code),
    date: date("date").notNull(),
    minutes: integer("minutes").notNull(),
    kcalEst: doublePrecision("kcal_est").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("activity_logs_user_date_idx").on(table.userId, table.date),
  ],
);

export const weightLogs = pgTable(
  "weight_logs",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    weightKg: doublePrecision("weight_kg").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.date] })],
);

export const reminders = pgTable(
  "reminders",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: text("kind").$type<ReminderKind>().notNull(),
    time: text("time").notNull(),
    timeZone: text("time_zone").notNull(),
    enabled: boolean("enabled").default(false).notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.kind] })],
);

export const calendarLinks = pgTable("calendar_links", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  calendarId: text("calendar_id").notNull(),
  eventIds: jsonb("event_ids")
    .$type<Partial<Record<ReminderKind, string>>>()
    .default({})
    .notNull(),
  connectedAt: timestamp("connected_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
  lastError: text("last_error"),
});
