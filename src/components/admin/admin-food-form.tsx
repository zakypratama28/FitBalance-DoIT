"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type AdminFoodFormInitial = {
  id: string;
  name: string;
  slug: string;
  aliases: string;
  tags: string;
  kcal100g: string;
  protein100g: string;
  fat100g: string;
  carb100g: string;
  fiber100g: string;
  sugar100g: string;
  sodiumMg100g: string;
  source: string;
  sourceRef: string;
  verified: boolean;
  portions: { label: string; grams: string }[];
};

type PortionRow = { label: string; grams: string };

type FormState = Omit<AdminFoodFormInitial, "id" | "portions"> & {
  portions: PortionRow[];
};

const emptyForm: FormState = {
  name: "",
  slug: "",
  aliases: "",
  tags: "",
  kcal100g: "",
  protein100g: "",
  fat100g: "",
  carb100g: "",
  fiber100g: "",
  sugar100g: "",
  sodiumMg100g: "",
  source: "",
  sourceRef: "",
  verified: true,
  portions: [],
};

function splitList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseNumber(value: string) {
  const trimmed = value.trim().replace(",", ".");
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

type ApiError = {
  error?: string;
  issues?: { path: string; message: string }[];
};

export function AdminFoodForm({ initial }: { initial?: AdminFoodFormInitial }) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(() =>
    initial
      ? {
          name: initial.name,
          slug: initial.slug,
          aliases: initial.aliases,
          tags: initial.tags,
          kcal100g: initial.kcal100g,
          protein100g: initial.protein100g,
          fat100g: initial.fat100g,
          carb100g: initial.carb100g,
          fiber100g: initial.fiber100g,
          sugar100g: initial.sugar100g,
          sodiumMg100g: initial.sodiumMg100g,
          source: initial.source,
          sourceRef: initial.sourceRef,
          verified: initial.verified,
          portions: initial.portions.map((portion) => ({ ...portion })),
        }
      : emptyForm,
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function patch(change: Partial<FormState>) {
    setForm((current) => ({ ...current, ...change }));
  }

  function patchPortion(index: number, change: Partial<PortionRow>) {
    setForm((current) => ({
      ...current,
      portions: current.portions.map((portion, i) =>
        i === index ? { ...portion, ...change } : portion,
      ),
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const required = {
      kcal100g: parseNumber(form.kcal100g),
      protein100g: parseNumber(form.protein100g),
      fat100g: parseNumber(form.fat100g),
      carb100g: parseNumber(form.carb100g),
    };
    if (
      required.kcal100g === null ||
      required.protein100g === null ||
      required.fat100g === null ||
      required.carb100g === null ||
      Object.values(required).some((value) => Number.isNaN(value))
    ) {
      setError("Kalori, protein, lemak, dan karbo wajib berupa angka.");
      return;
    }

    const optionalNumbers = {
      fiber100g: parseNumber(form.fiber100g),
      sugar100g: parseNumber(form.sugar100g),
      sodiumMg100g: parseNumber(form.sodiumMg100g),
    };
    if (Object.values(optionalNumbers).some((value) => Number.isNaN(value))) {
      setError("Angka serat, gula, dan natrium harus berupa angka atau dikosongkan.");
      return;
    }

    const portions = form.portions.map((portion) => ({
      label: portion.label.trim(),
      grams: parseNumber(portion.grams),
    }));
    if (portions.some((portion) => portion.grams === null || Number.isNaN(portion.grams))) {
      setError("Gram setiap porsi wajib berupa angka.");
      return;
    }

    setPending(true);
    try {
      const response = await fetch(
        initial ? `/api/admin/foods/${initial.id}` : "/api/admin/foods",
        {
          method: initial ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            name: form.name,
            slug: form.slug.trim() === "" ? null : form.slug.trim(),
            aliases: splitList(form.aliases),
            tags: splitList(form.tags),
            kcal100g: required.kcal100g,
            protein100g: required.protein100g,
            fat100g: required.fat100g,
            carb100g: required.carb100g,
            fiber100g: optionalNumbers.fiber100g,
            sugar100g: optionalNumbers.sugar100g,
            sodiumMg100g: optionalNumbers.sodiumMg100g,
            source: form.source,
            sourceRef: form.sourceRef,
            verified: form.verified,
            portions: portions.map((portion) => ({
              label: portion.label,
              grams: portion.grams as number,
            })),
          }),
        },
      );

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as ApiError | null;
        if (data?.error === "slug_taken") {
          setError("Slug sudah dipakai makanan lain.");
        } else if (data?.error === "forbidden") {
          setError("Akun ini bukan admin.");
        } else {
          setError(
            data?.issues?.[0]?.message ??
              "Data makanan belum bisa disimpan. Cek lagi, ya.",
          );
        }
        return;
      }

      router.push("/admin/makanan");
      router.refresh();
    } catch {
      setError("Tidak bisa terhubung ke server. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function handleDelete() {
    if (!initial || pending) return;
    if (
      !window.confirm(
        "Hapus makanan ini? Riwayat catatan pengguna tetap menyimpan snapshot gizinya.",
      )
    ) {
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/foods/${initial.id}`, {
        method: "DELETE",
      });
      if (!response.ok && response.status !== 404) {
        setError("Makanan belum bisa dihapus. Coba lagi.");
        return;
      }
      router.push("/admin/makanan");
      router.refresh();
    } catch {
      setError("Tidak bisa terhubung ke server. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <section className="flex flex-col gap-4 rounded-[22px] bg-card p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Label>
            Nama makanan
            <Input
              required
              maxLength={120}
              value={form.name}
              onChange={(event) => patch({ name: event.target.value })}
            />
          </Label>
          <Label>
            Slug (huruf kecil, angka, strip)
            <Input
              maxLength={80}
              placeholder="otomatis dari nama bila kosong"
              value={form.slug}
              onChange={(event) => patch({ slug: event.target.value })}
            />
          </Label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Label>
            Alias (pisahkan dengan koma)
            <Input
              value={form.aliases}
              onChange={(event) => patch({ aliases: event.target.value })}
            />
          </Label>
          <Label>
            Tag (pisahkan dengan koma)
            <Input
              placeholder="makan-siang, vegetarian"
              value={form.tags}
              onChange={(event) => patch({ tags: event.target.value })}
            />
          </Label>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Label>
            Kalori /100 g
            <Input
              required
              type="number"
              inputMode="decimal"
              step="0.1"
              min={0}
              max={1000}
              value={form.kcal100g}
              onChange={(event) => patch({ kcal100g: event.target.value })}
            />
          </Label>
          <Label>
            Protein (g)
            <Input
              required
              type="number"
              inputMode="decimal"
              step="0.1"
              min={0}
              max={100}
              value={form.protein100g}
              onChange={(event) => patch({ protein100g: event.target.value })}
            />
          </Label>
          <Label>
            Lemak (g)
            <Input
              required
              type="number"
              inputMode="decimal"
              step="0.1"
              min={0}
              max={100}
              value={form.fat100g}
              onChange={(event) => patch({ fat100g: event.target.value })}
            />
          </Label>
          <Label>
            Karbo (g)
            <Input
              required
              type="number"
              inputMode="decimal"
              step="0.1"
              min={0}
              max={100}
              value={form.carb100g}
              onChange={(event) => patch({ carb100g: event.target.value })}
            />
          </Label>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Label>
            Serat (g)
            <Input
              type="number"
              inputMode="decimal"
              step="0.1"
              min={0}
              max={100}
              value={form.fiber100g}
              onChange={(event) => patch({ fiber100g: event.target.value })}
            />
          </Label>
          <Label>
            Gula (g)
            <Input
              type="number"
              inputMode="decimal"
              step="0.1"
              min={0}
              max={100}
              value={form.sugar100g}
              onChange={(event) => patch({ sugar100g: event.target.value })}
            />
          </Label>
          <Label>
            Natrium (mg)
            <Input
              type="number"
              inputMode="decimal"
              step="0.1"
              min={0}
              max={100000}
              value={form.sodiumMg100g}
              onChange={(event) => patch({ sodiumMg100g: event.target.value })}
            />
          </Label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Label>
            Sumber data
            <Input
              required
              maxLength={60}
              placeholder="usda / resep / tkpi"
              value={form.source}
              onChange={(event) => patch({ source: event.target.value })}
            />
          </Label>
          <Label>
            Rujukan sumber
            <Input
              required
              maxLength={160}
              placeholder="mis. USDA FDC 168878"
              value={form.sourceRef}
              onChange={(event) => patch({ sourceRef: event.target.value })}
            />
          </Label>
        </div>
        <label className="flex items-center gap-2.5 text-sm font-bold">
          <input
            type="checkbox"
            className="size-5 accent-primary"
            checked={form.verified}
            onChange={(event) => patch({ verified: event.target.checked })}
          />
          Terverifikasi
        </label>
      </section>

      <section className="flex flex-col gap-3 rounded-[22px] bg-card p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold">Porsi rumah tangga</h3>
            <p className="text-xs text-muted-foreground">
              Contoh: 1 centong = 100 g. Label tidak boleh dobel.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              patch({ portions: [...form.portions, { label: "", grams: "" }] })
            }
          >
            Tambah porsi
          </Button>
        </div>
        {form.portions.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada porsi. Makanan tetap bisa dicatat per 100 g.</p>
        ) : (
          form.portions.map((portion, index) => (
            <div key={index} className="grid grid-cols-[1fr_120px_auto] items-end gap-2">
              <Label>
                Nama porsi
                <Input
                  maxLength={40}
                  placeholder="1 centong"
                  value={portion.label}
                  onChange={(event) => patchPortion(index, { label: event.target.value })}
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
                  value={portion.grams}
                  onChange={(event) => patchPortion(index, { grams: event.target.value })}
                />
              </Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  patch({ portions: form.portions.filter((_, i) => i !== index) })
                }
              >
                Hapus
              </Button>
            </div>
          ))
        )}
      </section>

      {error ? (
        <p role="alert" className="rounded-[16px] bg-warning-soft px-4 py-3 text-sm">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="submit" disabled={pending} className="sm:min-w-[220px]">
          {pending ? "Menyimpan..." : initial ? "Simpan perubahan" : "Simpan makanan"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => router.push("/admin/makanan")}
        >
          Batal
        </Button>
        {initial ? (
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={handleDelete}
            className="text-foreground sm:ml-auto"
          >
            Hapus makanan
          </Button>
        ) : null}
      </div>
    </form>
  );
}
