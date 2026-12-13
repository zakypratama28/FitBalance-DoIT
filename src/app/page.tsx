import { AppShell } from "@/components/app-shell";
import { BottomNav } from "@/components/bottom-nav";
import { Card } from "@/components/ui/card";

export default function Home() {
  return (
    <AppShell>
      <main className="flex flex-1 flex-col gap-4 px-5 pt-6 pb-28">
        <header>
          <p className="text-[13px] font-medium text-muted-foreground">
            Selamat datang
          </p>
          <h1 className="mt-0.5 text-[22px] font-extrabold tracking-tight">
            SeimbangKu
          </h1>
        </header>

        <section className="rounded-[28px] bg-hero p-5">
          <p className="text-[13px] font-semibold text-[#b8cfc2]">
            Fondasi tampilan
          </p>
          <p className="mt-2 text-[54px] leading-none font-extrabold tracking-[-1.5px] text-accent">
            360<span className="ml-1 text-lg">px</span>
          </p>
          <p className="mt-2 text-[13px] text-[#b8cfc2]">
            Mobile-first, disiapkan untuk layar berikutnya.
          </p>
        </section>

        <div className="grid grid-cols-2 gap-3">
          <Card className="p-4">
            <p className="text-xs font-semibold text-muted-foreground">Tema</p>
            <p className="mt-1 text-[15px] font-bold">Terang & gelap</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold text-muted-foreground">Font</p>
            <p className="mt-1 text-[15px] font-bold">Plus Jakarta Sans</p>
          </Card>
        </div>

        <Card className="p-4">
          <h2 className="text-[15px] font-bold">Komponen dasar siap</h2>
          <p className="mt-1 text-sm leading-5 text-muted-foreground">
            Tombol, input, dan kartu mengikuti token DESIGN.md.
          </p>
        </Card>
      </main>
      <BottomNav active="beranda" />
    </AppShell>
  );
}
