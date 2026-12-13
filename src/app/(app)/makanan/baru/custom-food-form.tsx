"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MealType } from "@/lib/diary/types";

type CustomFoodFormProps = {
  meal: MealType;
  date: string;
};

type ApiError = {
  issues?: { path: string; message: string }[];
};

function optionalNumber(value: string) {
  return value.trim() === "" ? undefined : Number(value);
}

export function CustomFoodForm({ meal, date }: CustomFoodFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [kcal, setKcal] = useState("");
  const [protein, setProtein] = useState("");
  const [fat, setFat] = useState("");
  const [carb, setCarb] = useState("");
  const [fiber, setFiber] = useState("");
  const [sugar, setSugar] = useState("");
  const [sodium, setSodium] = useState("");
  const [portionLabel, setPortionLabel] = useState("");
  const [portionGrams, setPortionGrams] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      const response = await fetch("/api/foods", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name,
          kcal100g: Number(kcal),
          protein100g: Number(protein),
          fat100g: Number(fat),
          carb100g: Number(carb),
          fiber100g: optionalNumber(fiber),
          sugar100g: optionalNumber(sugar),
          sodiumMg100g: optionalNumber(sodium),
          portions:
            portionLabel.trim() !== "" && portionGrams.trim() !== ""
              ? [
                  {
                    label: portionLabel,
                    grams: Number(portionGrams),
                  },
                ]
              : [],
        }),
      });

      if (!response.ok) {
        const data = (await response
          .json()
          .catch(() => null)) as ApiError | null;
        setError(
          data?.issues?.[0]?.message ??
            "Data makanan belum bisa disimpan. Cek lagi, ya.",
        );
        return;
      }

      const data = (await response.json()) as { food: { id: string } };
      router.push(`/porsi/${data.food.id}?meal=${meal}&date=${date}`);
      router.refresh();
    } catch {
      setError("Tidak bisa terhubung. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col gap-4 px-5 pt-5 pb-8">
      <div className="flex items-center gap-3">
        <Link
          href={`/tambah?meal=${meal}&date=${date}`}
          aria-label="Kembali"
          className="flex size-[46px] items-center justify-center rounded-[16px] bg-card text-lg"
        >
          ←
        </Link>
        <h1 className="text-xl font-extrabold">Buat makanan sendiri</h1>
      </div>

      <div className="rounded-[18px] bg-warning-soft px-4 py-3.5 text-[13px] leading-5">
        Angka ini kamu isi sendiri dan belum diverifikasi. Pakai label kemasan
        atau sumber yang jelas.
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Label>
          Nama makanan
          <Input
            required
            maxLength={120}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </Label>

        <div className="grid grid-cols-2 gap-2.5">
          <Label>
            Kalori / 100 g
            <Input
              type="number"
              inputMode="decimal"
              step="0.1"
              min={0}
              max={1000}
              required
              value={kcal}
              onChange={(event) => setKcal(event.target.value)}
            />
          </Label>
          <Label>
            Protein (g)
            <Input
              type="number"
              inputMode="decimal"
              step="0.1"
              min={0}
              max={100}
              required
              value={protein}
              onChange={(event) => setProtein(event.target.value)}
            />
          </Label>
          <Label>
            Lemak (g)
            <Input
              type="number"
              inputMode="decimal"
              step="0.1"
              min={0}
              max={100}
              required
              value={fat}
              onChange={(event) => setFat(event.target.value)}
            />
          </Label>
          <Label>
            Karbo (g)
            <Input
              type="number"
              inputMode="decimal"
              step="0.1"
              min={0}
              max={100}
              required
              value={carb}
              onChange={(event) => setCarb(event.target.value)}
            />
          </Label>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <Label>
            Serat
            <Input
              type="number"
              inputMode="decimal"
              step="0.1"
              min={0}
              max={100}
              value={fiber}
              onChange={(event) => setFiber(event.target.value)}
            />
          </Label>
          <Label>
            Gula
            <Input
              type="number"
              inputMode="decimal"
              step="0.1"
              min={0}
              max={100}
              value={sugar}
              onChange={(event) => setSugar(event.target.value)}
            />
          </Label>
          <Label>
            Natrium
            <Input
              type="number"
              inputMode="decimal"
              step="0.1"
              min={0}
              max={100000}
              value={sodium}
              onChange={(event) => setSodium(event.target.value)}
            />
          </Label>
        </div>

        <div className="rounded-[22px] bg-card p-4">
          <p className="text-[13px] font-bold">Porsi rumah tangga (opsional)</p>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <Label>
              Nama porsi
              <Input
                placeholder="1 centong"
                maxLength={40}
                value={portionLabel}
                onChange={(event) => setPortionLabel(event.target.value)}
              />
            </Label>
            <Label>
              Gram
              <Input
                type="number"
                inputMode="decimal"
                step="0.1"
                min={0.1}
                max={5000}
                value={portionGrams}
                onChange={(event) => setPortionGrams(event.target.value)}
              />
            </Label>
          </div>
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-[16px] bg-warning-soft px-4 py-3 text-sm"
          >
            {error}
          </p>
        ) : null}

        <div className="flex-1" />

        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Menyimpan..." : "Simpan dan atur porsi"}
        </Button>
      </form>
    </main>
  );
}
