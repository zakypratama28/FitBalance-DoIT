"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type WeightQuickLogProps = {
  initialWeight: number;
};

export function WeightQuickLog({ initialWeight }: WeightQuickLogProps) {
  const router = useRouter();
  const [weight, setWeight] = useState(String(initialWeight));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setSaved(false);

    try {
      const response = await fetch("/api/weights", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ weightKg: Number(weight) }),
      });

      if (!response.ok) {
        setError("Berat belum bisa disimpan. Cek angkanya, ya.");
        return;
      }

      setSaved(true);
      router.refresh();
    } catch {
      setError("Tidak bisa terhubung. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-[22px] bg-card p-4"
    >
      <Label>
        Berat hari ini (kg)
        <Input
          type="number"
          inputMode="decimal"
          step="0.1"
          min={30}
          max={300}
          required
          value={weight}
          onChange={(event) => {
            setWeight(event.target.value);
            setSaved(false);
          }}
        />
      </Label>
      {error ? (
        <p
          role="alert"
          className="rounded-[16px] bg-warning-soft px-4 py-3 text-sm"
        >
          {error}
        </p>
      ) : null}
      {saved ? (
        <p className="text-xs text-muted-foreground">Tersimpan.</p>
      ) : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Menyimpan..." : "Catat berat hari ini"}
      </Button>
    </form>
  );
}
