import { z } from "zod";
import { diaryDateSchema } from "./diary";

export const weightLogSchema = z
  .object({
    date: diaryDateSchema.optional(),
    weightKg: z.number().min(30).max(300),
  })
  .strict();
