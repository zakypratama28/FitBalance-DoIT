import Link from "next/link";
import { getAdminStats } from "@/lib/food/admin";

export default async function AdminHomePage() {
  const stats = await getAdminStats();

  const cards = [
    { label: "Makanan publik", value: stats.foods, href: "/admin/makanan", action: "Kelola makanan" },
    { label: "Porsi rumah tangga", value: stats.portions, href: "/admin/makanan", action: "Lihat porsi" },
    { label: "Aktivitas MET", value: stats.activities, href: "/admin/aktivitas", action: "Kelola aktivitas" },
  ];

  return (
    <>
      <div>
        <h2 className="text-[26px] font-extrabold tracking-tight">Ringkasan katalog</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          Perubahan di sini dipakai aplikasi web dan disinkronkan ke katalog aplikasi Android saat online.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="flex flex-col gap-3 rounded-[22px] bg-card p-5">
            <div>
              <p className="text-xs font-semibold text-muted-foreground">{card.label}</p>
              <p className="text-[34px] font-extrabold leading-none">{card.value}</p>
            </div>
            <Link
              href={card.href}
              className="text-sm font-bold underline underline-offset-4"
            >
              {card.action}
            </Link>
          </div>
        ))}
      </div>
      <div className="rounded-[18px] bg-warning-soft px-4 py-3.5 text-[13px] leading-5">
        Setiap makanan wajib punya <b>source</b> dan <b>source_ref</b>. Jangan mengarang angka gizi atau nilai MET.
        Catatan makanan pengguna memakai snapshot, jadi perubahan katalog tidak mengubah riwayat lama.
      </div>
    </>
  );
}
