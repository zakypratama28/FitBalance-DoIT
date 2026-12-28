import Link from "next/link";
import { listAdminFoods } from "@/lib/food/admin";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";

type AdminFoodsPageProps = {
  searchParams: Promise<{ q?: string }>;
};

export default async function AdminFoodsPage({ searchParams }: AdminFoodsPageProps) {
  const params = await searchParams;
  const query = (params.q ?? "").trim();
  const foods = await listAdminFoods(query);

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-[26px] font-extrabold tracking-tight">Makanan</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {foods.length} makanan ditampilkan{query ? ` untuk "${query}"` : ""}.
          </p>
        </div>
        <Link href="/admin/makanan/baru" className={buttonVariants({ size: "sm", className: "w-fit" })}>
          Tambah makanan
        </Link>
      </div>

      <form method="get" className="flex gap-2">
        <label className="flex-1">
          <span className="sr-only">Cari makanan</span>
          <Input name="q" defaultValue={query} placeholder="Cari nama, slug, atau alias" className="h-11 text-sm" />
        </label>
        <button type="submit" className={buttonVariants({ size: "sm", variant: "outline" })}>
          Cari
        </button>
      </form>

      <div className="rounded-[22px] bg-card px-4">
        {foods.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Tidak ada makanan yang cocok.</p>
        ) : (
          foods.map((food) => (
            <div
              key={food.id}
              className="flex items-center justify-between gap-3 border-b border-border py-3 last:border-b-0"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-bold">{food.name}</span>
                  <span
                    className={
                      food.verified
                        ? "rounded-full bg-accent px-2 py-0.5 text-[10px] font-extrabold text-accent-foreground"
                        : "rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground"
                    }
                  >
                    {food.verified ? "Terverifikasi" : "Belum"}
                  </span>
                  {food.ownerId ? (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                      Kustom pengguna
                    </span>
                  ) : null}
                </div>
                <div className="mt-0.5 truncate text-xs text-muted-foreground">
                  {food.slug ?? "tanpa slug"} · {Math.round(food.kcal100g)} kkal/100 g · {food.source}
                </div>
              </div>
              <Link
                href={`/admin/makanan/${food.id}`}
                className={buttonVariants({ size: "sm", variant: "outline", className: "shrink-0" })}
              >
                Ubah
              </Link>
            </div>
          ))
        )}
      </div>
    </>
  );
}
