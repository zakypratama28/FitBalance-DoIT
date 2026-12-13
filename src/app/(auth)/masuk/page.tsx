"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

type Mode = "sign-in" | "sign-up";

function errorMessage(mode: Mode, status: number | undefined) {
  if (status === 429) {
    return "Terlalu banyak percobaan. Tunggu sebentar, ya.";
  }

  return mode === "sign-in"
    ? "Email atau kata sandi belum cocok."
    : "Pendaftaran belum berhasil. Cek datamu atau pakai email lain.";
}

export default function MasukPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      const result =
        mode === "sign-up"
          ? await authClient.signUp.email({ name, email, password })
          : await authClient.signIn.email({ email, password });

      if (result.error) {
        setError(errorMessage(mode, result.error.status));
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Tidak bisa terhubung. Coba lagi, ya.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AppShell>
      <main className="flex flex-1 flex-col px-5 pt-8 pb-6">
        <h1 className="text-[30px] leading-tight font-extrabold tracking-[-0.5px]">
          Masuk atau daftar
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Supaya catatanmu aman dan bisa dibuka lagi.
        </p>

        <div
          role="group"
          aria-label="Pilih mode"
          className="mt-6 grid grid-cols-2 gap-1 rounded-[18px] bg-muted p-1"
        >
          <button
            type="button"
            aria-pressed={mode === "sign-in"}
            onClick={() => switchMode("sign-in")}
            className="h-11 rounded-[14px] text-sm font-bold aria-pressed:bg-card aria-pressed:shadow-sm"
          >
            Masuk
          </button>
          <button
            type="button"
            aria-pressed={mode === "sign-up"}
            onClick={() => switchMode("sign-up")}
            className="h-11 rounded-[14px] text-sm font-bold aria-pressed:bg-card aria-pressed:shadow-sm"
          >
            Daftar
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          {mode === "sign-up" ? (
            <Label>
              Nama
              <Input
                name="name"
                autoComplete="name"
                required
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </Label>
          ) : null}

          <Label>
            Email
            <Input
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Label>

          <Label>
            Kata sandi
            <Input
              name="password"
              type="password"
              autoComplete={
                mode === "sign-in" ? "current-password" : "new-password"
              }
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Label>

          {error ? (
            <p
              role="alert"
              className="rounded-[16px] bg-warning-soft px-4 py-3 text-sm leading-5 text-foreground"
            >
              {error}
            </p>
          ) : null}

          <Button type="submit" disabled={pending} className="mt-2 w-full">
            {pending
              ? "Memproses..."
              : mode === "sign-in"
                ? "Masuk"
                : "Buat akun"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs leading-5 text-muted-foreground">
          Masuk dengan email dulu. Verifikasi email dan kata sandi lupa
          menyusul sebelum rilis.
        </p>
      </main>
    </AppShell>
  );
}
