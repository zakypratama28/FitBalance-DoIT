"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function DeleteAccountForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (!response.ok) {
        setError("Kata sandi belum cocok. Akun belum dihapus.");
        return;
      }

      router.replace("/masuk");
      router.refresh();
    } catch {
      setError("Tidak bisa terhubung. Coba lagi, ya.");
    } finally {
      setPending(false);
    }
  }

  return (
    <details className="rounded-[22px] bg-card px-4">
      <summary className="flex min-h-[58px] cursor-pointer list-none items-center justify-between text-sm font-semibold text-[#9b3412] dark:text-warning">
        Hapus akun
        <span aria-hidden>→</span>
      </summary>
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 border-t border-border py-4"
      >
        <p className="text-xs leading-5 text-muted-foreground">
          Semua catatan, profil, dan izin data kesehatan ikut terhapus dan
          tidak bisa dikembalikan.
        </p>
        <Label>
          Kata sandi
          <Input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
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
        <Button
          type="submit"
          variant="outline"
          disabled={pending}
          className="w-full text-[#9b3412] dark:text-warning"
        >
          {pending ? "Menghapus..." : "Hapus akun permanen"}
        </Button>
      </form>
    </details>
  );
}
