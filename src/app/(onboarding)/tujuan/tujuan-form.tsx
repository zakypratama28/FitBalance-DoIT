"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChoiceCard } from "@/components/choice-card";
import { StepProgress } from "@/components/step-progress";
import { Button } from "@/components/ui/button";

type Goal = "lose" | "maintain";

export function TujuanForm() {
  const router = useRouter();
  const [goal, setGoal] = useState<Goal>("lose");

  return (
    <div className="flex flex-1 flex-col gap-4">
      <StepProgress step={1} />

      <div className="flex h-[180px] items-center justify-center rounded-[28px] bg-hero">
        <svg
          width="220"
          height="150"
          viewBox="0 0 220 150"
          aria-hidden
          className="h-[150px] w-[220px]"
        >
          <path
            d="M80 36 C68 24 92 18 80 4 M110 36 C98 24 122 18 110 4 M140 36 C128 24 152 18 140 4"
            fill="none"
            stroke="#B8CFC2"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M30 62 H190 C190 110 154 142 110 142 C66 142 30 110 30 62 Z"
            fill="#CDF463"
          />
          <circle cx="90" cy="96" r="6" fill="#12372A" />
          <circle cx="130" cy="96" r="6" fill="#12372A" />
          <path
            d="M94 114 C104 124 116 124 126 114"
            fill="none"
            stroke="#12372A"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M20 62 H200"
            stroke="#FFFFFF"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div>
        <h1 className="text-[30px] leading-tight font-extrabold tracking-[-0.5px]">
          Apa tujuanmu sekarang?
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Bisa diganti kapan saja. Kami pakai ini hanya untuk menghitung
          saranmu.
        </p>
      </div>

      <div className="flex flex-col gap-2.5">
        <ChoiceCard
          title="Turun pelan-pelan"
          description="Defisit ringan yang realistis"
          selected={goal === "lose"}
          onSelect={() => setGoal("lose")}
        />
        <ChoiceCard
          title="Jaga berat badan"
          description="Makan sesuai kebutuhan harian"
          selected={goal === "maintain"}
          onSelect={() => setGoal("maintain")}
        />
      </div>

      <div className="flex-1" />

      <Button
        type="button"
        className="w-full"
        onClick={() => router.push(`/skrining?goal=${goal}`)}
      >
        Lanjut
      </Button>
    </div>
  );
}
