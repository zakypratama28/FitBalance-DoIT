import "dotenv/config";
import { readFileSync } from "node:fs";
import { closeDb } from "../src/db";
import { parseFoodsCsv, parsePortionsCsv } from "../src/lib/food/csv";
import { importFoods } from "../src/lib/food/import";

const foodsPath = process.argv[2] ?? "data/seed/foods.csv";
const portionsPath = process.argv[3] ?? "data/seed/portions.csv";

function readCsv(path: string) {
  try {
    return readFileSync(path, "utf8");
  } catch {
    throw new Error(`Tidak bisa membaca ${path}`);
  }
}

async function main() {
  const foodRows = parseFoodsCsv(readCsv(foodsPath));
  const portionRows = parsePortionsCsv(readCsv(portionsPath));

  if (foodRows.length === 0) {
    console.log(`Tidak ada makanan di ${foodsPath}. Tidak ada yang diimpor.`);
    return;
  }

  const result = await importFoods(foodRows, portionRows);
  console.log(
    `Selesai: ${result.foods} makanan, ${result.portions} porsi dari ${foodsPath}.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
