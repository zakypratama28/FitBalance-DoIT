import { AdminFoodForm } from "@/components/admin/admin-food-form";

export default function AdminNewFoodPage() {
  return (
    <>
      <div>
        <h2 className="text-[26px] font-extrabold tracking-tight">Tambah makanan</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          Isi angka gizi dari sumber yang jelas. Kosongkan slug untuk dibuat otomatis dari nama.
        </p>
      </div>
      <AdminFoodForm />
    </>
  );
}
