import { z } from "zod";
import { diaryDateSchema } from "./diary";

export const activityLogSchema = z
  .object({
    activityCode: z.string().trim().min(1).max(20),
    minutes: z.number().int().min(5).max(600),
    date: diaryDateSchema.optional(),
  })
  .strict();
