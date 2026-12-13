"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { LogoutButton } from "@/components/logout-button";
import { SafetyNotice } from "@/components/safety-notice";
import { StepProgress } from "@/components/step-progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ACTIVITY_LABELS,
  GOAL_LABELS,
  SEX_LABELS,
} from "@/lib/labels";
import {
  clearScreeningDraft,
  readScreeningDraft,
} from "@/lib/onboarding";
import {
  ACTIVITY_LEVELS,
  SEXES,
  type ActivityLevel,
  type Goal,
  type Sex,
} from "@/lib/engine";
import { cn } from "@/lib/utils";

type InitialProfile = {
  birthDate: string;
  sex: Sex;
  heightCm: string;
  weightKg: string;
  activityLevel: ActivityLevel;
  targetWeightKg: string;
  timezone: string;
};

type DataFormProps = {
  goal: Goal;
  edit: boolean;
  initial: InitialProfile | null;
};

type ApiError = {
  error?: string;
  issues?: { path: string; message: string }[];
};

async function responseError(response: Response) {
  const data = (await response.json().catch(() => null)) as ApiError | null;
  if (data?.issues?.length) return data.issues[0].message;
  if (data?.error === "consent_required") {
    return "Izin data kesehatan belum aktif. Ulangi cek aman dulu.";
  }
  return "Ada yang belum bisa disimpan. Coba lagi, ya.";
}

export function DataForm({ goal, edit, initial }: DataFormProps) {
  const router = useRouter();
  const [birthDate, setBirthDate] = useState(initial?.birthDate ?? "");
  const [sex, setSex] = useState<Sex>(initial?.sex ?? "male");
  const [heightCm, setHeightCm] = useState(initial?.heightCm ?? "");
  const [weightKg, setWeightKg] = useState(initial?.weightKg ?? "");
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    initial?.activityLevel ?? "light",
  );
  const [targetWeightKg, setTargetWeightKg] = useState(
    initial?.targetWeightKg ?? "",
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [blocked, setBlocked] = useState(false);

  function profileBody() {
    return {
      birthDate,
      timezone:
        initial?.timezone ??
        Intl.DateTimeFormat().resolvedOptions().timeZone ??
        "Asia/Jakarta",
      sex,
      heightCm: Number(heightCm),
      weightKg: Number(weightKg),
      activityLevel,
      goal,
      targetWeightKg:
        targetWeightKg.trim() === "" ? null : Number(targetWeightKg),
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      if (!edit) {
        const draft = readScreeningDraft();
        if (!draft) {
          setError("Sesi cek aman tidak ditemukan. Ulangi dari awal.");
          return;
        }

        const body = profileBody();
        const screeningResponse = await fetch("/api/screening", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            birthDate: body.birthDate,
            timezone: body.timezone,
            heightCm: body.heightCm,
            weightKg: body.weightKg,
            ...draft,
          }),
        });

        if (!screeningResponse.ok) {
          setError(await responseError(screeningResponse));
          return;
        }

        const screening = await screeningResponse.json();
        if (screening.screening.status === "blocked") {
          clearScreeningDraft();
          setBlocked(true);
          return;
        }
      }

      const profileResponse = await fetch("/api/profile", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(profileBody()),
      });

      if (!profileResponse.ok) {
        const data = (await profileResponse
          .json()
          .catch(() => null)) as ApiError | null;
        if (data?.error === "underage") {
          clearScreeningDraft();
          setBlocked(true);
          return;
        }
        setError(await responseError(profileResponse));
        return;
      }

      clearScreeningDraft();
      router.push(edit ? "/profil" : "/target");
      router.refresh();
    } catch {
      setError("Tidak bisa terhubung. Coba lagi, ya.");
    } finally {
      setPending(false);
    }
  }

  if (blocked) {
    return (
      <div className="flex flex-1 flex-col gap-4">
        {!edit ? <StepProgress step={3} /> : null}
        <h1 className="text-[30px] leading-tight font-extrabold tracking-[-0.5px]">
          Kita belum bisa memberi target
        </h1>
        <SafetyNotice>
          SeimbangKu untuk dewasa 18 tahun ke atas. Untuk usia di bawah 18,
          pola makan sebaiknya dibahas dengan orang tua dan tenaga kesehatan.
        </SafetyNotice>
        <p className="text-sm leading-6 text-muted-foreground">
          Tidak ada data tubuh yang kami simpan.
        </p>
        <div className="flex-1" />
        <LogoutButton variant="outline" className="w-full" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4">
      {!edit ? <StepProgress step={3} /> : null}

      <div>
        <h1 className="text-[30px] leading-tight font-extrabold tracking-[-0.5px]">
          {edit ? "Ubah data tubuh" : "Kenalan dulu, yuk"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Dipakai untuk menghitung kebutuhan energimu.
          {!edit ? ` Tujuan: ${GOAL_LABELS[goal].toLowerCase()}.` : ""}
        </p>
      </div>

      <div className="flex flex-col gap-1.5 text-xs font-bold text-muted-foreground">
        Jenis kelamin (untuk rumus)
        <div className="grid grid-cols-2 gap-2 text-[15px]">
          {SEXES.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={sex === value}
              onClick={() => setSex(value)}
              className={cn(
                "h-[52px] rounded-[16px] font-bold transition-colors",
                sex === value
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-foreground",
              )}
            >
              {SEX_LABELS[value]}
            </button>
          ))}
        </div>
      </div>

      <Label>
        Tanggal lahir
        <Input
          type="date"
          required
          max={new Date().toISOString().slice(0, 10)}
          value={birthDate}
          onChange={(event) => setBirthDate(event.target.value)}
        />
      </Label>

      <div className="grid grid-cols-2 gap-2.5">
        <Label>
          Tinggi (cm)
          <Input
            type="number"
            inputMode="numeric"
            required
            min={100}
            max={250}
            value={heightCm}
            onChange={(event) => setHeightCm(event.target.value)}
          />
        </Label>
        <Label>
          Berat (kg)
          <Input
            type="number"
            inputMode="decimal"
            step="0.1"
            required
            min={30}
            max={300}
            value={weightKg}
            onChange={(event) => setWeightKg(event.target.value)}
          />
        </Label>
      </div>

      <Label>
        Aktivitas harian
        <select
          className="h-[52px] rounded-[16px] border-2 border-input bg-card px-3 text-[15px] font-bold text-foreground outline-none focus-visible:border-primary"
          value={activityLevel}
          onChange={(event) =>
            setActivityLevel(event.target.value as ActivityLevel)
          }
        >
          {ACTIVITY_LEVELS.map((value) => (
            <option key={value} value={value}>
              {ACTIVITY_LABELS[value]}
            </option>
          ))}
        </select>
      </Label>

      <Label>
        Berat tujuan (kg), boleh dikosongkan
        <Input
          type="number"
          inputMode="decimal"
          step="0.1"
          min={30}
          max={300}
          value={targetWeightKg}
          onChange={(event) => setTargetWeightKg(event.target.value)}
        />
      </Label>

      {error ? (
        <p
          role="alert"
          className="rounded-[16px] bg-warning-soft px-4 py-3 text-sm leading-5"
        >
          {error}
        </p>
      ) : null}

      <div className="flex-1" />

      <div className="flex flex-col gap-3">
        <Button type="submit" disabled={pending} className="w-full">
          {pending
            ? "Menghitung..."
            : edit
              ? "Simpan perubahan"
              : "Hitung targetku"}
        </Button>
        <Link
          href={edit ? "/profil" : `/skrining?goal=${goal}`}
          className="text-center text-sm font-bold text-muted-foreground"
        >
          Kembali
        </Link>
      </div>
    </form>
  );
}
