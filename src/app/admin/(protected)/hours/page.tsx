"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useCurrentAdmin } from "@/lib/admin/use-admin";
import { HoursManager } from "@/components/admin/hours-manager";
import type { BreakTime, StaffMember, WorkingHour } from "@/lib/supabase/types";

export default function HoursPage() {
  const admin = useCurrentAdmin();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [hours, setHours] = useState<WorkingHour[]>([]);
  const [breaks, setBreaks] = useState<BreakTime[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    const staffQuery =
      admin.role === "staff" && admin.staffId
        ? supabase.from("staff_members").select("*").eq("id", admin.staffId)
        : supabase.from("staff_members").select("*").order("sort_order");

    Promise.all([staffQuery, supabase.from("working_hours").select("*"), supabase.from("break_times").select("*")]).then(
      ([{ data: s }, { data: h }, { data: b }]) => {
        setStaff(s ?? []);
        setHours(h ?? []);
        setBreaks(b ?? []);
        setLoading(false);
      },
    );
  }, [admin.role, admin.staffId]);

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">Çalışma Saatleri</h1>
      <p className="mt-1 text-sm text-neutral-500">Her ekip üyesi için haftalık program ve molalar.</p>
      <div className="mt-8">
        {/* HoursManager derives its selected-staff tab from staff[0] on mount — must not render before the fetch resolves. */}
        {!loading && (
          <HoursManager staff={staff} hours={hours} breaks={breaks} canEdit={admin.role === "owner" || admin.role === "admin"} />
        )}
      </div>
    </div>
  );
}
