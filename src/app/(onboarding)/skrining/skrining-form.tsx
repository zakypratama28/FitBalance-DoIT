"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { SafetyNotice } from "@/components/safety-notice";
import { StepProgress } from "@/components/step-progress";
import { Button } from "@/components/ui/button";
import { grantConsentForOnboarding } from "@/lib/consent-actions";
import { saveScreeningDraft } from "@/lib/onboarding";
import { SCOFF_QUESTIONS } from "@/lib/safety/scoff";

type SkriningFormProps = {
  goal: "lose" | "maintain";
  alreadyConsented: boolean;
};

export function SkriningForm({
  goal,
  alreadyConsented,
}: SkriningFormProps) {
  const router = useRouter();
  const [pregnant, setPregnant] = useState(false);
  const [medical, setMedical] = useState(false);
  const [scoff, setScoff] = useState<boolean[]>(() =>
    Array<boolean>(5).fill(false),
  );
  const [none, setNone] = useState(false);
  const [consent, setConsent] = useState(alreadyConsented);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function chooseNone(checked: boolean) {
    setNone(checked);
    if (checked) {
      setPregnant(false);
      setMedical(false);
      setScoff(Array<boolean>(5).fill(false));
    }
  }

  function toggleScoff(index: number, checked: boolean) {
    setNone(false);
    setScoff((current) =>
      current.map((answer, position) =>
        position === index ? checked : answer,
      ),
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!consent) {
      setError("Centang persetujuan dulu supaya kami boleh memproses datamu.");
      return;
    }

    setPending(true);
    try {
      if (!alreadyConsented) {
        const result = await grantConsentForOnboarding();
        if (!result.ok) {
          setError("Persetujuan belum tersimpan. Coba lagi.");
          return;
        }
      }

      saveScreeningDraft({
        pregnantOrBreastfeeding: pregnant,
        medicalCondition: medical,
        scoffAnswers: scoff,
      });
      router.push(`/data?goal=${goal}`);
    } catch {
      setError("Tidak bisa menyimpan persetujuan. Coba lagi, ya.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4">
      <StepProgress step={2} />

      <div>
        <h1 className="text-[30px] leading-tight font-extrabold tracking-[-0.5px]">
          Cek aman dulu, ya
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Ada yang cocok denganmu? Jawabanmu menentukan saran yang aman.
        </p>
      </div>

      <SafetyNotice>
        Jawab dengan jujur. Ini penyaring awal, bukan diagnosis.
      </SafetyNotice>

      <div className="rounded-[22px] bg-card px-4 text-sm font-semibold">
        <label className="flex min-h-14 items-center gap-3 border-b border-border">
          <input
            type="checkbox"
            className="size-[22px] accent-primary"
            checked={pregnant}
            onChange={(event) => {
              setNone(false);
              setPregnant(event.target.checked);
            }}
          />
          Sedang hamil atau menyusui
        </label>
        <label className="flex min-h-14 items-center gap-3 border-b border-border">
          <input
            type="checkbox"
            className="size-[22px] accent-primary"
            checked={medical}
            onChange={(event) => {
              setNone(false);
              setMedical(event.target.checked);
            }}
          />
          Punya kondisi medis soal makanan
        </label>
        <label className="flex min-h-14 items-center gap-3">
          <input
            type="checkbox"
            className="size-[22px] accent-primary"
            checked={none}
            onChange={(event) => chooseNone(event.target.checked)}
          />
          Tidak ada yang cocok
        </label>
      </div>

      <fieldset className="rounded-[22px] bg-card px-4 text-sm font-semibold">
        <legend className="sr-only">Pertanyaan skrining makan</legend>
        {scoff.map((answer, index) => (
          <label
            key={index}
            className={`flex min-h-14 items-center gap-3 ${
              index < 4 ? "border-b border-border" : ""
            }`}
          >
            <input
              type="checkbox"
              className="size-[22px] accent-primary"
              checked={answer}
              onChange={(event) => toggleScoff(index, event.target.checked)}
            />
            {SCOFF_QUESTIONS[index]}
          </label>
        ))}
      </fieldset>

      <div className="rounded-[18px] bg-warning-soft px-4 py-3.5 text-[13px] leading-5">
        Kalau ada yang cocok, kami tidak memberi target defisit. Kamu akan
        diarahkan ke tenaga kesehatan.
      </div>

      <label className="flex items-start gap-3 rounded-[18px] bg-card px-4 py-3.5 text-[13px] leading-5">
        <input
          type="checkbox"
          className="mt-0.5 size-[22px] shrink-0 accent-primary"
          checked={consent}
          disabled={alreadyConsented}
          onChange={(event) => setConsent(event.target.checked)}
        />
        Saya setuju data kesehatan saya diproses untuk menghitung saran. Bisa
        dicabut kapan saja di Profil.
      </label>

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
          {pending ? "Menyimpan..." : "Lanjut"}
        </Button>
        <Link
          href="/tujuan"
          className="text-center text-sm font-bold text-muted-foreground"
        >
          Kembali
        </Link>
      </div>
    </form>
  );
}
