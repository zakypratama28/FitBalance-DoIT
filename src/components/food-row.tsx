import Link from "next/link";
import { formatKcal } from "@/lib/format";
import type { FoodWithPortions } from "@/lib/food/search";

type FoodRowProps = {
  food: FoodWithPortions;
  href: string;
};

export function FoodRow({ food, href }: FoodRowProps) {
  const portion = food.portions[0];
  const grams = portion?.grams ?? 100;
  const kcal = (food.kcal100g * grams) / 100;
  const detail = portion
    ? `${portion.label} · ${formatKcal(kcal)} kkal`
    : `100 g · ${formatKcal(kcal)} kkal`;

  return (
    <div className="flex min-h-[66px] items-center justify-between gap-3 border-b border-border last:border-b-0">
      <div className="min-w-0">
        <div className="truncate text-sm font-bold">{food.name}</div>
        <div className="text-xs text-muted-foreground">{detail}</div>
      </div>
      <Link
        href={href}
        aria-label={`Tambah ${food.name}`}
        className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-muted text-[22px] font-semibold"
      >
        +
      </Link>
    </div>
  );
}
