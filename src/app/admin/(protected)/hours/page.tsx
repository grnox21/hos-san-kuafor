import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { HoursManager } from "@/components/admin/hours-manager";

export const metadata: Metadata = { title: "Çalışma Saatleri" };

export default async function HoursPage() {
  const admin = await requireAdmin();
  const supabase = await createClient();

  const staffQuery =
    admin.role === "staff" && admin.staffId
      ? supabase.from("staff_members").select("*").eq("id", admin.staffId)
      : supabase.from("staff_members").select("*").order("sort_order");

  const [{ data: staff }, { data: hours }, { data: breaks }] = await Promise.all([
    staffQuery,
    supabase.from("working_hours").select("*"),
    supabase.from("break_times").select("*"),
  ]);

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">Çalışma Saatleri</h1>
      <p className="mt-1 text-sm text-neutral-500">Her ekip üyesi için haftalık program ve molalar.</p>
      <div className="mt-8">
        <HoursManager
          staff={staff ?? []}
          hours={hours ?? []}
          breaks={breaks ?? []}
          canEdit={admin.role === "owner" || admin.role === "admin"}
        />
      </div>
    </div>
  );
}
