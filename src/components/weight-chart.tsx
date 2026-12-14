import { formatGrams } from "@/lib/format";
import type { WeightEntry } from "@/lib/weight/summary";

type WeightChartProps = {
  logs: WeightEntry[];
};

function shortDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

export function WeightChart({ logs }: WeightChartProps) {
  const points = logs.slice(-30);

  if (points.length < 2) {
    return (
      <p className="mt-4 text-sm text-muted-foreground">
        Catat beberapa hari lagi untuk melihat tren.
      </p>
    );
  }

  const width = 310;
  const height = 150;
  const weights = points.map((point) => point.weightKg);
  const min = Math.min(...weights);
  const max = Math.max(...weights);
  const range = Math.max(max - min, 0.5);
  const padding = 14;

  const coords = points.map((point, index) => {
    const x = (index / (points.length - 1)) * (width - 2 * padding) + padding;
    const y =
      height - padding - ((point.weightKg - min) / range) * (height - 2 * padding);
    return { x, y };
  });

  const line = coords
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point.y}`)
    .join(" ");
  const area = `${line} L${coords[coords.length - 1].x} ${height} L${coords[0].x} ${height} Z`;
  const last = coords[coords.length - 1];

  return (
    <>
      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Grafik berat badan dari ${formatGrams(points[0].weightKg)} ke ${formatGrams(points[points.length - 1].weightKg)} kilogram`}
        className="mt-3 block"
      >
        {[0.25, 0.5, 0.75].map((ratio) => (
          <path
            key={ratio}
            d={`M0 ${height * ratio} H${width}`}
            stroke="var(--border)"
            strokeWidth="1"
          />
        ))}
        <path d={area} fill="var(--accent)" opacity="0.25" />
        <path
          d={line}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={last.x} cy={last.y} r="6" fill="var(--primary)" />
      </svg>
      <div className="mt-2 flex justify-between text-xs text-muted-foreground">
        <span>
          {shortDate(points[0].date)} · {formatGrams(points[0].weightKg)} kg
        </span>
        <span>
          {shortDate(points[points.length - 1].date)} ·{" "}
          {formatGrams(points[points.length - 1].weightKg)} kg
        </span>
      </div>
    </>
  );
}
