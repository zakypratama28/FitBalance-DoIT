import Link from "next/link";
import { redirect } from "next/navigation";
import { SafetyNotice } from "@/components/safety-notice";
import { StepProgress } from "@/components/step-progress";
import { buttonVariants } from "@/components/ui/button";
import { formatKcal } from "@/lib/format";
import { getProfileContext } from "@/lib/profile/context";
import { getSessionUser } from "@/lib/session";

export default async function TargetPage() {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");

  const context = await getProfileContext(user.id);
  if (!context.profile) redirect("/tujuan");
  if (!context.screening) {
    redirect(`/skrining?goal=${context.profile.goal}`);
  }

  const plan = context.plan;

  return (
    <div className="flex flex-1 flex-col gap-4">
      <StepProgress step={4} />

      {plan ? (
        <>
          <h1 className="text-[30px] leading-tight font-extrabold tracking-[-0.5px]">
            Ini perkiraan targetmu
          </h1>

          <div className="rounded-[28px] bg-hero px-5 py-6 text-center">
            <div className="text-[64px] leading-none font-extrabold tracking-[-2px] text-accent">
              {formatKcal(plan.targetKcal)}
            </div>
            <div className="mt-1.5 text-sm text-[#b8cfc2]">
              {plan.targetMode === "deficit"
                ? "kkal per hari"
                : "kkal untuk jaga berat badan"}
            </div>
          </div>

          <div className="rounded-[22px] bg-card px-4 text-sm">
            <div className="flex min-h-[52px] items-center justify-between border-b border-border">
              <span>Energi saat istirahat (BMR)</span>
              <b>{formatKcal(plan.bmr)}</b>
            </div>
            <div className="flex min-h-[52px] items-center justify-between border-b border-border">
              <span>Dengan aktivitas</span>
              <b>{formatKcal(plan.tdee)}</b>
            </div>
            <div className="flex min-h-[52px] items-center justify-between">
              <span>
                {plan.targetMode === "deficit"
                  ? "Defisit harian"
                  : "Mode jaga"}
              </span>
              <b>
                {plan.targetMode === "deficit"
                  ? `−${formatKcal(plan.deficitKcal)}`
                  : "Tanpa defisit"}
              </b>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center text-xs text-muted-foreground">
            <div className="rounded-[18px] bg-card p-3">
              <div className="text-xl font-extrabold text-foreground">
                {Math.round(plan.macros.proteinG)} g
              </div>
              Protein
            </div>
            <div className="rounded-[18px] bg-card p-3">
              <div className="text-xl font-extrabold text-foreground">
                {Math.round(plan.macros.carbG)} g
              </div>
              Karbo
            </div>
            <div className="rounded-[18px] bg-card p-3">
              <div className="text-xl font-extrabold text-foreground">
                {Math.round(plan.macros.fatG)} g
              </div>
              Lemak
            </div>
          </div>

          {plan.limitedByNormalBmi ? (
            <SafetyNotice tone="info">
              IMT-mu sudah normal, jadi kami hanya memakai defisit santai.
            </SafetyNotice>
          ) : null}

          {plan.limitedByFloor ? (
            <SafetyNotice tone="info">
              Target mengikuti batas aman minimum, bukan defisit penuh.
            </SafetyNotice>
          ) : null}

          <p className="text-[13px] leading-5 text-muted-foreground">
            Ini estimasi, bukan resep medis. Kita sesuaikan lagi setelah 2
            sampai 4 minggu dari tren berat badanmu.
          </p>
        </>
      ) : (
        <>
          <h1 className="text-[30px] leading-tight font-extrabold tracking-[-0.5px]">
            {context.consent
              ? "Kamu tidak sendirian"
              : "Izin data kesehatan dicabut"}
          </h1>
          <SafetyNotice>
            {context.consent
              ? "Kami menyembunyikan target dan sisa kalori. Kalau pola makan terasa sulit, bicara dengan tenaga kesehatan atau orang yang kamu percaya."
              : "Kami berhenti menghitung angka sampai kamu memberi izin lagi di Profil."}
          </SafetyNotice>
          {context.consent ? (
            <p className="text-sm leading-6 text-muted-foreground">
              Fokus ke pola makan dan perasaan kenyang dulu. Angka bisa
              dinyalakan lagi nanti lewat Profil.
            </p>
          ) : null}
        </>
      )}

      <div className="flex-1" />

      <Link href="/beranda" className={buttonVariants({ className: "w-full" })}>
        Lanjut
      </Link>
    </div>
  );
}
