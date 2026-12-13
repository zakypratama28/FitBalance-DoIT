import { z } from "zod";
import { isValidIsoDate } from "@/lib/date";
import { MEAL_TYPES } from "@/lib/diary/types";

export const mealTypeSchema = z.enum(MEAL_TYPES);

export const diaryDateSchema = z
  .string()
  .refine(isValidIsoDate, "Tanggal tidak valid");

export const addDiaryItemSchema = z
  .object({
    date: diaryDateSchema.optional(),
    mealType: mealTypeSchema,
    foodId: z.string().uuid(),
    grams: z.number().min(0.1).max(5000),
  })
  .strict();

export const updateDiaryItemSchema = z
  .object({
    grams: z.number().min(0.1).max(5000),
  })
  .strict();
