import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { isAdminEmail } from "@/lib/admin";
import { getSessionUser } from "@/lib/session";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");
  if (!isAdminEmail(user.email)) notFound();

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6">
      <header className="flex flex-col gap-3 rounded-[22px] bg-hero px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#b8cfc2]">SeimbangKu</p>
          <h1 className="text-xl font-extrabold">Dashboard Admin</h1>
        </div>
        <nav aria-label="Menu admin" className="flex flex-wrap gap-2 text-sm font-bold">
          <Link className="rounded-[12px] bg-white/10 px-3 py-2 hover:bg-white/20" href="/admin">
            Ringkasan
          </Link>
          <Link className="rounded-[12px] bg-white/10 px-3 py-2 hover:bg-white/20" href="/admin/makanan">
            Makanan
          </Link>
          <Link className="rounded-[12px] bg-white/10 px-3 py-2 hover:bg-white/20" href="/admin/aktivitas">
            Aktivitas
          </Link>
          <Link className="rounded-[12px] bg-accent px-3 py-2 text-accent-foreground" href="/">
            Kembali ke aplikasi
          </Link>
        </nav>
      </header>
      <main className="flex flex-1 flex-col gap-4 pb-8">{children}</main>
      <p className="text-xs text-muted-foreground">
        Masuk sebagai {user.email}. Data kesehatan pengguna tidak ditampilkan di halaman admin.
      </p>
    </div>
  );
}
