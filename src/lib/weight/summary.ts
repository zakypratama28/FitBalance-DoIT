import { addDaysIso } from "@/lib/date";

export type WeightEntry = {
  date: string;
  weightKg: number;
};

export function average7Day(logs: WeightEntry[], today: string) {
  const start = addDaysIso(today, -6);
  const window = logs.filter(
    (log) => log.date >= start && log.date <= today,
  );

  if (window.length === 0) return null;

  return window.reduce((total, log) => total + log.weightKg, 0) / window.length;
}

export function weightChange(logs: WeightEntry[]) {
  if (logs.length < 2) return null;

  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  const first = sorted[0];
  const last = sorted[sorted.length - 1];

  return last.weightKg - first.weightKg;
}
