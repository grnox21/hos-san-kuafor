import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { StaffManager } from "@/components/admin/staff-manager";

export const metadata: Metadata = { title: "Ekip" };

export default async function StaffPage() {
  const admin = await requireAdmin(["owner", "admin"]);
  const supabase = await createClient();
  const [{ data: staff }, { data: photos }, { data: adminUsers }] = await Promise.all([
    supabase.from("staff_members").select("*").order("sort_order"),
    supabase.from("staff_photos").select("*").order("sort_order"),
    supabase.from("admin_users").select("staff_id").eq("role", "staff"),
  ]);

  const staffIdsWithLogin = new Set((adminUsers ?? []).map((a) => a.staff_id).filter(Boolean));

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">Ekip</h1>
      <p className="mt-1 text-sm text-neutral-500">Profiller, galeriler ve giriş hesapları.</p>
      <div className="mt-8">
        <StaffManager
          staff={staff ?? []}
          photos={photos ?? []}
          staffIdsWithLogin={staffIdsWithLogin}
          canDelete={admin.role === "owner"}
        />
      </div>
    </div>
  );
}
