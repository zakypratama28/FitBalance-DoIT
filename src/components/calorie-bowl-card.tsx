import { formatKcal } from "@/lib/format";

type CalorieBowlCardProps = {
  targetKcal: number;
  consumedKcal: number;
  remainingKcal: number;
  empty: boolean;
};

export function CalorieBowlCard({
  targetKcal,
  consumedKcal,
  remainingKcal,
  empty,
}: CalorieBowlCardProps) {
  const ratio =
    targetKcal > 0 ? Math.min(consumedKcal / targetKcal, 1) : 0;
  const fillHeight = 70 * ratio;
  const fillY = 96 - fillHeight;
  const over = remainingKcal < 0;

  return (
    <section className="flex flex-col gap-3.5 rounded-[28px] bg-hero p-5 text-white">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[13px] font-semibold text-[#b8cfc2]">
            {empty ? "Jatah hari ini" : "Sisa hari ini"}
          </p>
          <p className="mt-1 text-[54px] leading-none font-extrabold tracking-[-1.5px] text-accent">
            {formatKcal(empty ? targetKcal : remainingKcal)}
          </p>
          <p className="mt-1 text-[13px] text-[#b8cfc2]">
            {empty
              ? "kkal, belum ada catatan"
              : over
                ? "kkal, lewat sedikit. Satu hari tidak menentukan hasil."
                : "kkal, masih ada ruang"}
          </p>
        </div>

        <svg
          width="150"
          height="100"
          viewBox="0 0 150 100"
          role="img"
          aria-label={`Mangkuk terisi ${Math.round(ratio * 100)} persen dari target`}
        >
          <defs>
            <clipPath id="calorie-bowl-clip">
              <path d="M8 26 H142 C142 66 113 96 75 96 C37 96 8 66 8 26 Z" />
            </clipPath>
          </defs>
          <path
            d="M55 18 C49 12 61 9 55 2 M76 18 C70 12 82 9 76 2 M97 18 C91 12 103 9 97 2"
            fill="none"
            stroke="#B8CFC2"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <g clipPath="url(#calorie-bowl-clip)">
            <rect x="0" y="26" width="150" height="70" fill="#1F4D3C" />
            <rect
              x="0"
              y={fillY}
              width="150"
              height={fillHeight + 4}
              fill="#CDF463"
            />
          </g>
          <path
            d="M4 26 H146"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="flex items-center justify-between rounded-[16px] bg-[#1f4d3c] px-3.5 py-2.5 text-xs text-[#b8cfc2]">
        <div>
          Target
          <div className="text-base font-bold text-white">
            {formatKcal(targetKcal)}
          </div>
        </div>
        <div aria-hidden>−</div>
        <div>
          Masuk
          <div className="text-base font-bold text-white">
            {formatKcal(consumedKcal)}
          </div>
        </div>
        <div aria-hidden>=</div>
        <div>
          Sisa
          <div className="text-base font-bold text-accent">
            {formatKcal(remainingKcal)}
          </div>
        </div>
      </div>
    </section>
  );
}
