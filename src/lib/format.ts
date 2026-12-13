const kcalFormat = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

const gramFormat = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 1,
});

export function formatKcal(value: number) {
  return kcalFormat.format(Math.round(value));
}

export function formatGrams(value: number) {
  return gramFormat.format(value);
}
