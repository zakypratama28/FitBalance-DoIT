import Link from "next/link";
import { MEAL_LABELS } from "@/lib/labels";
import type { MealType } from "@/lib/diary/types";
import { formatKcal } from "@/lib/format";

type MealRowProps = {
  mealType: MealType;
  itemNames: string[];
  kcal: number;
  addHref: string;
  showNumbers: boolean;
  canAdd: boolean;
};

export function MealRow({
  mealType,
  itemNames,
  kcal,
  addHref,
  showNumbers,
  canAdd,
}: MealRowProps) {
  const label = MEAL_LABELS[mealType];
  const summary =
    itemNames.length > 0 ? itemNames.join(", ") : "Belum dicatat";

  return (
    <div className="flex min-h-14 items-center justify-between gap-3 border-b border-border last:border-b-0">
      <div className="min-w-0">
        <div className="text-sm font-bold">{label}</div>
        <div className="truncate text-xs text-muted-foreground">{summary}</div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {showNumbers ? (
          <span className="text-sm font-bold">{formatKcal(kcal)}</span>
        ) : null}
        {canAdd ? (
          <Link
            href={addHref}
            aria-label={`Tambah ${label}`}
            className="flex size-11 items-center justify-center rounded-[14px] bg-muted text-[22px] font-semibold"
          >
            +
          </Link>
        ) : null}
      </div>
    </div>
  );
}
