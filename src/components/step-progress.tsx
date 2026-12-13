type StepProgressProps = {
  step: number;
  total?: number;
};

export function StepProgress({ step, total = 4 }: StepProgressProps) {
  return (
    <div
      role="img"
      aria-label={`Langkah ${step} dari ${total}`}
      className="flex gap-1.5"
    >
      {Array.from({ length: total }, (_, index) => (
        <div
          key={index}
          className={`h-1.5 flex-1 rounded-full ${
            index < step ? "bg-primary" : "bg-border"
          }`}
        />
      ))}
    </div>
  );
}
