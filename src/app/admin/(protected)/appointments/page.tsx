import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { AppointmentsTable } from "@/components/admin/appointments-table";

export const metadata: Metadata = { title: "Randevular" };

export default async function AppointmentsPage() {
  const admin = await requireAdmin();
  const supabase = await createClient();

  const [{ data: staff }, { data: services }] = await Promise.all([
    supabase.from("staff_members").select("*").order("sort_order"),
    supabase.from("services").select("*").eq("is_active", true).order("sort_order"),
  ]);

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">Randevular</h1>
      <p className="mt-1 text-sm text-neutral-500">Tüm randevuları görüntüleyin ve yönetin.</p>

      <div className="mt-8">
        <AppointmentsTable role={admin.role} staffId={admin.staffId} staff={staff ?? []} services={services ?? []} />
      </div>
    </div>
  );
}
