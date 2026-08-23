"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useCurrentAdmin } from "@/lib/admin/use-admin";
import { CalendarView } from "@/components/admin/calendar-view";
import type { StaffMember } from "@/lib/supabase/types";

export default function CalendarPage() {
  const admin = useCurrentAdmin();
  const [staff, setStaff] = useState<StaffMember[]>([]);

  useEffect(() => {
    const supabase = createClient();
    const staffQuery =
      admin.role === "staff" && admin.staffId
        ? supabase.from("staff_members").select("*").eq("id", admin.staffId)
        : supabase.from("staff_members").select("*").order("sort_order");
    staffQuery.then(({ data }) => setStaff(data ?? []));
  }, [admin.role, admin.staffId]);

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">Takvim</h1>
      <p className="mt-1 text-sm text-neutral-500">Haftalık randevu görünümü.</p>
      <div className="mt-8">
        <CalendarView staff={staff} role={admin.role} staffId={admin.staffId} />
      </div>
    </div>
  );
}
