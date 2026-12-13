import { cn } from "@/lib/utils";

type ChoiceCardProps = {
  title: string;
  description: string;
  selected: boolean;
  onSelect: () => void;
};

export function ChoiceCard({
  title,
  description,
  selected,
  onSelect,
}: ChoiceCardProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "min-h-[72px] w-full rounded-[20px] border-2 bg-card px-4 py-3.5 text-left transition-colors",
        selected ? "border-primary" : "border-transparent",
      )}
    >
      <span className="block text-base font-bold">{title}</span>
      <span className="mt-0.5 block text-[13px] text-muted-foreground">
        {description}
      </span>
    </button>
  );
}
