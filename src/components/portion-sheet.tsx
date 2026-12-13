"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatGrams, formatKcal } from "@/lib/format";
import { MEAL_LABELS } from "@/lib/labels";
import { snapshotNutrition } from "@/lib/diary/snapshot";
import type { MealType } from "@/lib/diary/types";
import { cn } from "@/lib/utils";

type PortionFood = {
  id: string;
  name: string;
  kcal100g: number;
  protein100g: number;
  fat100g: number;
  carb100g: number;
  source: string;
  sourceRef: string;
  portions: { id: string; label: string; grams: number }[];
};

type PortionSheetProps = {
  food: PortionFood;
  meal: MealType;
  date: string;
  remaining: number | null;
};

export function PortionSheet({
  food,
  meal,
  date,
  remaining,
}: PortionSheetProps) {
  const router = useRouter();
  const [selected, setSelected] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [gramsInput, setGramsInput] = useState("100");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const portion = food.portions[selected];
  const grams = portion
    ? portion.grams * quantity
    : Number(gramsInput);
  const snapshot = snapshotNutrition(food, Number.isFinite(grams) ? grams : 0);
  const left =
    remaining === null ? null : remaining - snapshot.kcalSnapshot;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!Number.isFinite(grams) || grams <= 0) {
      setError("Jumlah porsi belum valid.");
      return;
    }

    setPending(true);
    try {
      const response = await fetch("/api/diary", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          date,
          mealType: meal,
          foodId: food.id,
          grams,
        }),
      });

      if (!response.ok) {
        setError(
          response.status === 404
            ? "Makanan ini tidak bisa dicatat."
            : "Belum bisa menyimpan. Coba lagi, ya.",
        );
        return;
      }

      router.push("/beranda");
      router.refresh();
    } catch {
      setError("Tidak bisa terhubung. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col justify-end bg-[#4a5a52]">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3.5 rounded-t-[32px] bg-background px-5 pt-3.5 pb-6"
      >
        <div className="mx-auto h-1.5 w-11 rounded-full bg-border" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold">{food.name}</h1>
            <p className="text-[13px] text-muted-foreground">
              {portion
                ? `${portion.label} sekitar ${formatGrams(portion.grams)} g`
                : "Atur jumlah dalam gram"}
            </p>
          </div>
          <Link
            href={`/tambah?meal=${meal}&date=${date}`}
            aria-label="Tutup"
            className="flex size-11 items-center justify-center rounded-[14px] bg-card text-xl"
          >
            ×
          </Link>
        </div>

        {food.portions.length > 1 ? (
          <div className="flex flex-wrap gap-2">
            {food.portions.map((item, index) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected === index}
                onClick={() => setSelected(index)}
                className={cn(
                  "min-h-11 rounded-[14px] px-4 text-sm font-bold",
                  selected === index
                    ? "bg-primary text-primary-foreground"
                    : "bg-card text-foreground",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        ) : null}

        {portion ? (
          <div className="flex items-center justify-between rounded-[24px] bg-card p-4">
            <button
              type="button"
              aria-label="Kurangi porsi"
              onClick={() =>
                setQuantity((current) => Math.max(0.5, current - 0.5))
              }
              className="flex size-14 items-center justify-center rounded-[18px] bg-muted text-[28px]"
            >
              −
            </button>
            <div className="text-center">
              <div className="text-[40px] leading-none font-extrabold">
                {formatGrams(quantity)}
              </div>
              <div className="text-[13px] text-muted-foreground">
                {portion.label}
              </div>
            </div>
            <button
              type="button"
              aria-label="Tambah porsi"
              onClick={() =>
                setQuantity((current) => Math.min(5, current + 0.5))
              }
              className="flex size-14 items-center justify-center rounded-[18px] bg-primary text-[28px] text-primary-foreground"
            >
              +
            </button>
          </div>
        ) : (
          <label className="flex flex-col gap-1.5 text-xs font-bold text-muted-foreground">
            Jumlah (gram)
            <Input
              type="number"
              inputMode="decimal"
              step="0.1"
              min={1}
              max={5000}
              value={gramsInput}
              onChange={(event) => setGramsInput(event.target.value)}
            />
          </label>
        )}

        <div className="flex flex-col gap-3 rounded-[24px] bg-hero p-[18px] text-white">
          <div className="flex items-baseline gap-2">
            <span className="text-[44px] leading-none font-extrabold text-accent">
              {formatKcal(snapshot.kcalSnapshot)}
            </span>
            <span className="text-sm text-[#b8cfc2]">kkal</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs text-[#b8cfc2]">
            <div>
              <div className="text-lg font-bold text-white">
                {formatGrams(snapshot.proteinSnapshot)} g
              </div>
              Protein
            </div>
            <div>
              <div className="text-lg font-bold text-white">
                {formatGrams(snapshot.carbSnapshot)} g
              </div>
              Karbo
            </div>
            <div>
              <div className="text-lg font-bold text-white">
                {formatGrams(snapshot.fatSnapshot)} g
              </div>
              Lemak
            </div>
          </div>
        </div>

        <div className="rounded-[16px] bg-accent px-4 py-3 text-[13px] font-bold text-accent-foreground">
          {left === null
            ? "Angka sisa kalori sedang disembunyikan."
            : left >= 0
              ? `Setelah ini masih sisa ${formatKcal(left)} kkal`
              : `Lewat ${formatKcal(-left)} kkal dari target, tidak apa-apa`}
        </div>

        <p className="text-xs text-muted-foreground">
          {food.source === "user"
            ? "Sumber: data kamu sendiri, belum diverifikasi."
            : `Sumber: ${food.source} · ${food.sourceRef}`}
        </p>

        {error ? (
          <p
            role="alert"
            className="rounded-[16px] bg-warning-soft px-4 py-3 text-sm"
          >
            {error}
          </p>
        ) : null}

        <Button type="submit" disabled={pending} className="w-full">
          {pending
            ? "Menyimpan..."
            : `Tambah ke ${MEAL_LABELS[meal].toLowerCase()}`}
        </Button>
      </form>
    </main>
  );
}
