import { z } from "zod";
import { calcBmi } from "@/lib/engine/bmi";
import {
  ACTIVITY_LEVELS,
  GOALS,
  SEXES,
} from "@/lib/engine/types";
import {
  calculateAge,
  isValidIsoDate,
  isValidTimeZone,
} from "@/lib/date";

const metricsSchema = z.object({
  birthDate: z
    .string()
    .refine(isValidIsoDate, "Tanggal lahir tidak valid"),
  timezone: z
    .string()
    .refine(isValidTimeZone, "Zona waktu tidak dikenal")
    .default("Asia/Jakarta"),
  heightCm: z.number().min(100).max(250),
  weightKg: z.number().min(30).max(300),
});

function checkAge(
  data: { birthDate: string; timezone: string },
  ctx: z.RefinementCtx,
) {
  const age = calculateAge(data.birthDate, data.timezone);
  if (age < 0) {
    ctx.addIssue({
      code: "custom",
      message: "Tanggal lahir belum lewat",
      path: ["birthDate"],
    });
  }
  if (age > 120) {
    ctx.addIssue({
      code: "custom",
      message: "Usia maksimal 120 tahun",
      path: ["birthDate"],
    });
  }
}

export const profileInputSchema = metricsSchema
  .extend({
    sex: z.enum(SEXES),
    activityLevel: z.enum(ACTIVITY_LEVELS),
    goal: z.enum(GOALS),
    targetWeightKg: z.number().min(30).max(300).nullish(),
  })
  .strict()
  .superRefine((data, ctx) => {
    checkAge(data, ctx);

    if (
      data.targetWeightKg != null &&
      calcBmi(data.targetWeightKg, data.heightCm) < 18.5
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Berat tujuan tidak boleh di bawah IMT 18,5",
        path: ["targetWeightKg"],
      });
    }
  });

export const screeningInputSchema = metricsSchema
  .extend({
    pregnantOrBreastfeeding: z.boolean(),
    medicalCondition: z.boolean(),
    scoffAnswers: z.array(z.boolean()).length(5),
  })
  .strict()
  .superRefine(checkAge);

export type ProfileInput = z.infer<typeof profileInputSchema>;
export type ScreeningInput = z.infer<typeof screeningInputSchema>;
