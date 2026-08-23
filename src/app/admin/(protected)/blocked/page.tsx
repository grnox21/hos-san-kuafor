"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useCurrentAdmin } from "@/lib/admin/use-admin";
import { BlockedTimesManager } from "@/components/admin/blocked-times-manager";
import type { BlockedTime, StaffMember } from "@/lib/supabase/types";

export default function BlockedTimesPage() {
  const admin = useCurrentAdmin();
  const [blocked, setBlocked] = useState<BlockedTime[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    let query = supabase.from("blocked_times").select("*").order("start_at", { ascending: false });
    if (admin.role === "staff" && admin.staffId) {
      query = query.or(`staff_id.eq.${admin.staffId},staff_id.is.null`);
    }
    Promise.all([query, supabase.from("staff_members").select("*").order("sort_order")]).then(
      ([{ data: b }, { data: s }]) => {
        setBlocked(b ?? []);
        setStaff(s ?? []);
        setLoading(false);
      },
    );
  }, [admin.role, admin.staffId]);

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">Kapalı Zamanlar</h1>
      <p className="mt-1 text-sm text-neutral-500">İzin, tatil veya özel etkinlikler için randevuya kapatın.</p>
      <div className="mt-8">
        {!loading && (
          <BlockedTimesManager
            blocked={blocked}
            staff={staff}
            canEdit={admin.role === "owner" || admin.role === "admin"}
          />
        )}
      </div>
    </div>
  );
}
