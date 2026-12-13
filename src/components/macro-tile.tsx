type MacroTileProps = {
  label: string;
  usedG: number;
  targetG: number;
  colorClass: string;
};

export function MacroTile({
  label,
  usedG,
  targetG,
  colorClass,
}: MacroTileProps) {
  const percent =
    targetG > 0 ? Math.min((usedG / targetG) * 100, 100) : 0;

  return (
    <div className="rounded-[18px] bg-card p-3">
      <div className="text-xs font-semibold text-muted-foreground">
        {label}
      </div>
      <div className="text-[17px] font-extrabold">
        {Math.round(usedG)}
        <span className="text-xs font-medium text-muted-foreground">
          /{targetG} g
        </span>
      </div>
      <div className="mt-1.5 h-1.5 rounded-full bg-muted">
        <div
          className={`h-1.5 rounded-full ${colorClass}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
