import { parse } from "csv-parse/sync";
import { z } from "zod";

const macroNumber = z
  .string()
  .trim()
  .min(1)
  .transform(Number)
  .pipe(z.number().min(0).max(100));

const kcalNumber = z
  .string()
  .trim()
  .min(1)
  .transform(Number)
  .pipe(z.number().min(0).max(1000));

const optionalNumber = z
  .string()
  .trim()
  .transform((value) => (value === "" ? null : Number(value)))
  .pipe(z.number().min(0).max(100000).nullable());

const list = z
  .string()
  .default("")
  .transform((value) =>
    value
      .split("|")
      .map((item) => item.trim())
      .filter(Boolean),
  );

const slug = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug hanya huruf kecil, angka, dan tanda hubung");

const foodRowSchema = z
  .object({
    slug,
    name: z.string().trim().min(1).max(120),
    aliases: list,
    kcal_100g: kcalNumber,
    protein_100g: macroNumber,
    fat_100g: macroNumber,
    carb_100g: macroNumber,
    fiber_100g: optionalNumber,
    sugar_100g: optionalNumber,
    sodium_mg_100g: optionalNumber,
    tags: list,
    source: z.string().trim().min(1).max(40),
    source_ref: z.string().trim().min(1).max(200),
  })
  .strict();

const portionRowSchema = z
  .object({
    food_slug: slug,
    label: z.string().trim().min(1).max(40),
    grams: z
      .string()
      .trim()
      .min(1)
      .transform(Number)
      .pipe(z.number().min(0.1).max(5000)),
  })
  .strict();

export type FoodCsvRow = z.infer<typeof foodRowSchema>;
export type PortionCsvRow = z.infer<typeof portionRowSchema>;

const parseOptions = {
  columns: (header: string[]) => header.map((name) => name.trim()),
  skip_empty_lines: true,
  trim: true,
  bom: true,
};

function firstIssue(error: z.ZodError) {
  const issue = error.issues[0];
  return issue ? `${issue.path.join(".")}: ${issue.message}` : "tidak valid";
}

export function parseFoodsCsv(text: string) {
  const rows = parse(text, parseOptions) as Record<string, string>[];
  const foods = rows.map((row, index) => {
    const result = foodRowSchema.safeParse(row);
    if (!result.success) {
      throw new Error(
        `Baris makanan ${index + 2} ${firstIssue(result.error)}`,
      );
    }
    return result.data;
  });

  const seen = new Set<string>();
  for (const food of foods) {
    if (seen.has(food.slug)) {
      throw new Error(`Slug makanan dobel: ${food.slug}`);
    }
    seen.add(food.slug);
  }

  return foods;
}

export function parsePortionsCsv(text: string) {
  const rows = parse(text, parseOptions) as Record<string, string>[];
  const portions = rows.map((row, index) => {
    const result = portionRowSchema.safeParse(row);
    if (!result.success) {
      throw new Error(
        `Baris porsi ${index + 2} ${firstIssue(result.error)}`,
      );
    }
    return result.data;
  });

  const seen = new Set<string>();
  for (const portion of portions) {
    const key = `${portion.food_slug}|${portion.label}`;
    if (seen.has(key)) {
      throw new Error(
        `Porsi dobel untuk ${portion.food_slug}: ${portion.label}`,
      );
    }
    seen.add(key);
  }

  return portions;
}
