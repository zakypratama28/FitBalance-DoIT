import { AdminActivityManager } from "@/components/admin/admin-activity-manager";
import { listAdminActivities } from "@/lib/food/admin";

export default async function AdminActivitiesPage() {
  const activities = await listAdminActivities();

  return (
    <>
      <div>
        <h2 className="text-[26px] font-extrabold tracking-tight">Aktivitas MET</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          Nilai MET mengikuti Compendium. Perubahan nama dan MET dipakai untuk estimasi kalori baru; catatan lama
          tetap memakai nilai saat dicatat.
        </p>
      </div>
      <AdminActivityManager initial={activities} />
    </>
  );
}
