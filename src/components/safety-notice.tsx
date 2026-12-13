import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SafetyNoticeProps = {
  tone?: "warning" | "info";
  children: ReactNode;
  className?: string;
};

export function SafetyNotice({
  tone = "warning",
  children,
  className,
}: SafetyNoticeProps) {
  return (
    <div
      className={cn(
        "rounded-[18px] px-4 py-3.5 text-[13px] leading-5",
        tone === "warning"
          ? "bg-warning-soft text-foreground"
          : "bg-muted text-muted-foreground",
        className,
      )}
    >
      {children}
    </div>
  );
}
