import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { BlockedTimesManager } from "@/components/admin/blocked-times-manager";

export const metadata: Metadata = { title: "Kapalı Zamanlar" };

export default async function BlockedTimesPage() {
  const admin = await requireAdmin();
  const supabase = await createClient();

  let query = supabase.from("blocked_times").select("*").order("start_at", { ascending: false });
  if (admin.role === "staff" && admin.staffId) {
    query = query.or(`staff_id.eq.${admin.staffId},staff_id.is.null`);
  }
  const [{ data: blocked }, { data: staff }] = await Promise.all([
    query,
    supabase.from("staff_members").select("*").order("sort_order"),
  ]);

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">Kapalı Zamanlar</h1>
      <p className="mt-1 text-sm text-neutral-500">İzin, tatil veya özel etkinlikler için randevuya kapatın.</p>
      <div className="mt-8">
        <BlockedTimesManager
          blocked={blocked ?? []}
          staff={staff ?? []}
          canEdit={admin.role === "owner" || admin.role === "admin"}
        />
      </div>
    </div>
  );
}
