import { describe, expect, it } from "vitest";
import { parseFoodsCsv, parsePortionsCsv } from "./csv";

const header =
  "slug,name,aliases,kcal_100g,protein_100g,fat_100g,carb_100g,fiber_100g,sugar_100g,sodium_mg_100g,tags,source,source_ref";

describe("parseFoodsCsv", () => {
  it("mengurai angka, alias, tag, dan kolom kosong", () => {
    const csv = `${header}
nasi-putih,"Nasi putih, masak",beras|nasi,175,3.5,0.5,40,,,2,pokok|nasi,tkpi,tkpi-hal-1
`;

    const [food] = parseFoodsCsv(csv);

    expect(food.name).toBe("Nasi putih, masak");
    expect(food.aliases).toEqual(["beras", "nasi"]);
    expect(food.kcal_100g).toBe(175);
    expect(food.fiber_100g).toBeNull();
    expect(food.sodium_mg_100g).toBe(2);
    expect(food.tags).toEqual(["pokok", "nasi"]);
  });

  it("menerima template kosong", () => {
    expect(parseFoodsCsv(`${header}\n`)).toEqual([]);
  });

  it("menolak sumber yang kosong", () => {
    const csv = `${header}
nasi-putih,Nasi putih,,175,3.5,0.5,40,,,2,,tkpi,
`;

    expect(() => parseFoodsCsv(csv)).toThrow(/source_ref/);
  });

  it("menolak angka negatif", () => {
    const csv = `${header}
nasi-putih,Nasi putih,,175,3.5,-1,40,,,2,,tkpi,ref
`;

    expect(() => parseFoodsCsv(csv)).toThrow(/fat_100g/);
  });

  it("menolak slug dobel", () => {
    const row =
      "nasi-putih,Nasi putih,,175,3.5,0.5,40,,,2,,tkpi,ref";
    const csv = `${header}\n${row}\n${row}\n`;

    expect(() => parseFoodsCsv(csv)).toThrow(/dobel/);
  });
});

describe("parsePortionsCsv", () => {
  it("mengurai porsi", () => {
    const csv = `food_slug,label,grams
nasi-putih,1 centong,100
`;

    expect(parsePortionsCsv(csv)).toEqual([
      { food_slug: "nasi-putih", label: "1 centong", grams: 100 },
    ]);
  });

  it("menolak porsi dobel", () => {
    const csv = `food_slug,label,grams
nasi-putih,1 centong,100
nasi-putih,1 centong,120
`;

    expect(() => parsePortionsCsv(csv)).toThrow(/dobel/);
  });
});
