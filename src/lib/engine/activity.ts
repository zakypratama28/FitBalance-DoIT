export type ActivityEstimateInput = {
  met: number;
  weightKg: number;
  minutes: number;
};

export function estimateActivityKcal({
  met,
  weightKg,
  minutes,
}: ActivityEstimateInput) {
  return ((met - 1) * 3.5 * weightKg * minutes) / 200;
}
