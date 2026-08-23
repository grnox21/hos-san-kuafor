"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useCurrentAdmin } from "@/lib/admin/use-admin";
import { AppointmentsTable } from "@/components/admin/appointments-table";
import type { Service, StaffMember } from "@/lib/supabase/types";

export default function AppointmentsPage() {
  const admin = useCurrentAdmin();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      supabase.from("staff_members").select("*").order("sort_order"),
      supabase.from("services").select("*").eq("is_active", true).order("sort_order"),
    ]).then(([{ data: s }, { data: sv }]) => {
      setStaff(s ?? []);
      setServices(sv ?? []);
      setLoading(false);
    });
  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">Randevular</h1>
      <p className="mt-1 text-sm text-neutral-500">Tüm randevuları görüntüleyin ve yönetin.</p>

      <div className="mt-8">
        {/* Mounted only once loaded — several Manager/Table components seed
            their own local state from these props on mount, so a stale
            empty array at first render would never get corrected. */}
        {!loading && (
          <AppointmentsTable role={admin.role} staffId={admin.staffId} staff={staff} services={services} />
        )}
      </div>
    </div>
  );
}
