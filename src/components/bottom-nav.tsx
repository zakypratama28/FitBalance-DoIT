import { Home, Plus, Soup } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type BottomNavProps = {
  active?: "beranda" | "saran" | "tambah";
};

export function BottomNav({ active = "beranda" }: BottomNavProps) {
  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto flex min-h-[76px] w-full max-w-[430px] items-center justify-around rounded-t-[24px] bg-card pb-[env(safe-area-inset-bottom)] text-[11px] font-bold"
    >
      <Link
        href="/"
        aria-current={active === "beranda" ? "page" : undefined}
        className={cn(
          "flex h-12 w-16 flex-col items-center justify-center gap-[3px]",
          active === "beranda" ? "text-foreground" : "text-muted-foreground",
        )}
      >
        <Home aria-hidden className="size-[22px]" strokeWidth={2.4} />
        Beranda
      </Link>
      <Link
        href="/tambah"
        aria-label="Catat makanan"
        aria-current={active === "tambah" ? "page" : undefined}
        className="flex size-[58px] items-center justify-center rounded-[20px] bg-primary text-accent dark:text-primary-foreground"
      >
        <Plus aria-hidden className="size-7" strokeWidth={2.8} />
      </Link>
      <Link
        href="/saran"
        aria-current={active === "saran" ? "page" : undefined}
        className={cn(
          "flex h-12 w-16 flex-col items-center justify-center gap-[3px]",
          active === "saran" ? "text-foreground" : "text-muted-foreground",
        )}
      >
        <Soup aria-hidden className="size-[22px]" strokeWidth={2.4} />
        Saran
      </Link>
    </nav>
  );
}
