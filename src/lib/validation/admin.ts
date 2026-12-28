import { z } from "zod";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const portionSchema = z
  .object({
    label: z.string().trim().min(1, "Label porsi wajib diisi").max(40),
    grams: z.number().min(0.1).max(5000),
  })
  .strict();

const portionsSchema = z
  .array(portionSchema)
  .max(20)
  .default([])
  .superRefine((portions, ctx) => {
    const labels = new Set<string>();
    portions.forEach((portion, index) => {
      if (labels.has(portion.label)) {
        ctx.addIssue({
          code: "custom",
          message: "Label porsi tidak boleh dobel",
          path: [index, "label"],
        });
      }
      labels.add(portion.label);
    });
  });

export const adminFoodSchema = z
  .object({
    name: z.string().trim().min(1, "Nama makanan wajib diisi").max(120),
    slug: z
      .string()
      .trim()
      .max(80)
      .regex(slugPattern, "Slug hanya huruf kecil, angka, dan strip")
      .nullable()
      .optional(),
    aliases: z
      .array(z.string().trim().min(1).max(60))
      .max(10)
      .default([]),
    kcal100g: z.number().min(0).max(1000),
    protein100g: z.number().min(0).max(100),
    fat100g: z.number().min(0).max(100),
    carb100g: z.number().min(0).max(100),
    fiber100g: z.number().min(0).max(100).nullish(),
    sugar100g: z.number().min(0).max(100).nullish(),
    sodiumMg100g: z.number().min(0).max(100000).nullish(),
    tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
    source: z.string().trim().min(1, "Sumber data wajib diisi").max(60),
    sourceRef: z.string().trim().min(1, "Rujukan sumber wajib diisi").max(160),
    verified: z.boolean().default(false),
    portions: portionsSchema,
  })
  .strict();

export type AdminFoodInput = z.infer<typeof adminFoodSchema>;

export const adminActivitySchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(1)
      .max(20)
      .regex(/^[A-Za-z0-9_-]+$/, "Kode hanya huruf, angka, strip, dan garis bawah"),
    name: z.string().trim().min(1, "Nama aktivitas wajib diisi").max(120),
    met: z.number().min(0.5, "MET minimal 0,5").max(30, "MET maksimal 30"),
  })
  .strict();

export type AdminActivityInput = z.infer<typeof adminActivitySchema>;

export const adminActivityUpdateSchema = z
  .object({
    name: z.string().trim().min(1, "Nama aktivitas wajib diisi").max(120),
    met: z.number().min(0.5, "MET minimal 0,5").max(30, "MET maksimal 30"),
  })
  .strict();

export type AdminActivityUpdateInput = z.infer<typeof adminActivityUpdateSchema>;
