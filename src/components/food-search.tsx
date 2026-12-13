"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FoodRow } from "@/components/food-row";
import { Input } from "@/components/ui/input";
import type { FoodWithPortions } from "@/lib/food/search";
import { MEAL_LABELS } from "@/lib/labels";
import type { MealType } from "@/lib/diary/types";

type FoodSearchProps = {
  meal: MealType;
  date: string;
};

export function FoodSearch({ meal, date }: FoodSearchProps) {
  const [query, setQuery] = useState("");
  const [foods, setFoods] = useState<FoodWithPortions[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/foods?q=${encodeURIComponent(query)}&limit=30`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          setError("Daftar makanan belum bisa dimuat.");
          return;
        }
        const data = (await response.json()) as { foods: FoodWithPortions[] };
        setFoods(data.foods);
      } catch (fetchError) {
        if (!(fetchError instanceof DOMException)) {
          setError("Tidak bisa terhubung. Coba lagi.");
        }
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const backHref = "/beranda";
  const customHref = `/makanan/baru?meal=${meal}&date=${date}`;

  return (
    <main className="flex flex-1 flex-col gap-3.5 px-5 pt-5 pb-8">
      <div className="flex items-center gap-3">
        <Link
          href={backHref}
          aria-label="Kembali"
          className="flex size-[46px] items-center justify-center rounded-[16px] bg-card text-lg"
        >
          ←
        </Link>
        <h1 className="text-xl font-extrabold">
          Catat {MEAL_LABELS[meal].toLowerCase()}
        </h1>
      </div>

      <label className="flex flex-col gap-1.5 text-xs font-bold text-muted-foreground">
        Cari makanan
        <Input
          type="search"
          placeholder="Contoh: tempe goreng"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>

      <div className="flex gap-2">
        <Link
          href={customHref}
          className="flex min-h-11 flex-1 items-center justify-center rounded-[14px] bg-accent px-4 text-sm font-bold text-accent-foreground"
        >
          Buat makanan sendiri
        </Link>
      </div>

      {error ? (
        <p className="rounded-[16px] bg-warning-soft px-4 py-3 text-sm">
          {error}
        </p>
      ) : null}

      <div className="rounded-[22px] bg-card px-4">
        {loading && foods.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Memuat makanan...
          </p>
        ) : foods.length === 0 ? (
          <div className="py-6 text-center text-sm text-muted-foreground">
            <p>Tidak ada makanan yang cocok.</p>
            <p className="mt-1">Coba kata lain atau buat sendiri.</p>
          </div>
        ) : (
          foods.map((food) => (
            <FoodRow
              key={food.id}
              food={food}
              href={`/porsi/${food.id}?meal=${meal}&date=${date}`}
            />
          ))
        )}
      </div>
    </main>
  );
}
