import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { CalendarView } from "@/components/admin/calendar-view";

export const metadata: Metadata = { title: "Takvim" };

export default async function CalendarPage() {
  const admin = await requireAdmin();
  const supabase = await createClient();
  const staffQuery =
    admin.role === "staff" && admin.staffId
      ? supabase.from("staff_members").select("*").eq("id", admin.staffId)
      : supabase.from("staff_members").select("*").order("sort_order");
  const { data: staff } = await staffQuery;

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">Takvim</h1>
      <p className="mt-1 text-sm text-neutral-500">Haftalık randevu görünümü.</p>
      <div className="mt-8">
        <CalendarView staff={staff ?? []} role={admin.role} staffId={admin.staffId} />
      </div>
    </div>
  );
}
