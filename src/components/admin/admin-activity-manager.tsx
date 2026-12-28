"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ActivityItem = { code: string; name: string; met: number };

type ApiError = {
  error?: string;
  issues?: { path: string; message: string }[];
};

function errorMessage(data: ApiError | null, fallback: string) {
  if (data?.error === "code_taken") return "Kode aktivitas sudah dipakai.";
  if (data?.error === "in_use") {
    return "Aktivitas tidak bisa dihapus karena sudah tercatat di riwayat pengguna.";
  }
  if (data?.error === "forbidden") return "Akun ini bukan admin.";
  return data?.issues?.[0]?.message ?? fallback;
}

function ActivityRow({
  activity,
  onDeleted,
}: {
  activity: ActivityItem;
  onDeleted: (code: string) => void;
}) {
  const [name, setName] = useState(activity.name);
  const [met, setMet] = useState(String(activity.met));
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (pending) return;
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/activities/${encodeURIComponent(activity.code)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, met: Number(met.replace(",", ".")) }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as ApiError | null;
        setError(errorMessage(data, "Aktivitas belum bisa disimpan."));
        return;
      }
      setMessage("Tersimpan.");
    } catch {
      setError("Tidak bisa terhubung ke server. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function remove() {
    if (pending) return;
    if (!window.confirm(`Hapus aktivitas "${activity.name}"?`)) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/activities/${encodeURIComponent(activity.code)}`, {
        method: "DELETE",
      });
      if (response.status === 204) {
        onDeleted(activity.code);
        return;
      }
      const data = (await response.json().catch(() => null)) as ApiError | null;
      setError(errorMessage(data, "Aktivitas belum bisa dihapus."));
    } catch {
      setError("Tidak bisa terhubung ke server. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-2 border-b border-border py-3 last:border-b-0">
      <div className="grid grid-cols-[86px_1fr_92px_auto] items-end gap-2">
        <div className="pb-3 text-xs font-bold text-muted-foreground">{activity.code}</div>
        <Label>
          Nama
          <Input value={name} onChange={(event) => setName(event.target.value)} />
        </Label>
        <Label>
          MET
          <Input
            type="number"
            inputMode="decimal"
            step="0.1"
            min={0.5}
            max={30}
            value={met}
            onChange={(event) => setMet(event.target.value)}
          />
        </Label>
        <div className="flex gap-1.5">
          <Button type="button" size="sm" disabled={pending} onClick={save}>
            {pending ? "..." : "Simpan"}
          </Button>
          <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={remove}>
            Hapus
          </Button>
        </div>
      </div>
      {error ? (
        <p role="alert" className="text-xs font-semibold text-foreground">
          {error}
        </p>
      ) : null}
      {message ? <p className="text-xs text-muted-foreground">{message}</p> : null}
    </div>
  );
}

export function AdminActivityManager({ initial }: { initial: ActivityItem[] }) {
  const [items, setItems] = useState(initial);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [met, setMet] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/activities", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code, name, met: Number(met.replace(",", ".")) }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as ApiError | null;
        setError(errorMessage(data, "Aktivitas belum bisa ditambahkan."));
        return;
      }
      const data = (await response.json()) as { activity: ActivityItem };
      setItems((current) => [...current, data.activity].sort((a, b) => a.name.localeCompare(b.name)));
      setCode("");
      setName("");
      setMet("");
    } catch {
      setError("Tidak bisa terhubung ke server. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className="rounded-[22px] bg-card px-4">
        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Belum ada aktivitas.</p>
        ) : (
          items.map((activity) => (
            <ActivityRow
              key={activity.code}
              activity={activity}
              onDeleted={(deletedCode) =>
                setItems((current) => current.filter((item) => item.code !== deletedCode))
              }
            />
          ))
        )}
      </div>

      <form onSubmit={add} className="flex flex-col gap-3 rounded-[22px] bg-card p-4 sm:p-5">
        <h3 className="text-sm font-extrabold">Tambah aktivitas</h3>
        <div className="grid gap-3 sm:grid-cols-[120px_1fr_120px_auto] sm:items-end">
          <Label>
            Kode
            <Input
              required
              maxLength={20}
              placeholder="17000"
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
          </Label>
          <Label>
            Nama aktivitas
            <Input
              required
              maxLength={120}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </Label>
          <Label>
            MET
            <Input
              required
              type="number"
              inputMode="decimal"
              step="0.1"
              min={0.5}
              max={30}
              value={met}
              onChange={(event) => setMet(event.target.value)}
            />
          </Label>
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? "Menyimpan..." : "Tambah"}
          </Button>
        </div>
        {error ? (
          <p role="alert" className="rounded-[14px] bg-warning-soft px-3 py-2 text-xs">
            {error}
          </p>
        ) : null}
      </form>
    </>
  );
}
