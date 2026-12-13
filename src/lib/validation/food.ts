import { z } from "zod";

const portionSchema = z
  .object({
    label: z.string().trim().min(1).max(40),
    grams: z.number().min(0.1).max(5000),
  })
  .strict();

export const customFoodSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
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
    portions: z.array(portionSchema).max(20).default([]),
  })
  .strict()
  .superRefine((data, ctx) => {
    const labels = new Set<string>();
    data.portions.forEach((portion, index) => {
      if (labels.has(portion.label)) {
        ctx.addIssue({
          code: "custom",
          message: "Label porsi tidak boleh dobel",
          path: ["portions", index, "label"],
        });
      }
      labels.add(portion.label);
    });
  });

export type CustomFoodInput = z.infer<typeof customFoodSchema>;
