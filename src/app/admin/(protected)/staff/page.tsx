"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRequireRole } from "@/lib/admin/use-admin";
import { StaffManager } from "@/components/admin/staff-manager";
import type { StaffMember, StaffPhoto } from "@/lib/supabase/types";

export default function StaffPage() {
  const admin = useRequireRole(["owner", "admin"]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [photos, setPhotos] = useState<StaffPhoto[]>([]);
  const [staffIdsWithLogin, setStaffIdsWithLogin] = useState<Set<string>>(new Set());

  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      supabase.from("staff_members").select("*").order("sort_order"),
      supabase.from("staff_photos").select("*").order("sort_order"),
      supabase.from("admin_users").select("staff_id").eq("role", "staff"),
    ]).then(([{ data: s }, { data: p }, { data: adminUsers }]) => {
      setStaff(s ?? []);
      setPhotos(p ?? []);
      setStaffIdsWithLogin(new Set((adminUsers ?? []).map((a) => a.staff_id).filter((id): id is string => !!id)));
    });
  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">Ekip</h1>
      <p className="mt-1 text-sm text-neutral-500">Profiller, galeriler ve giriş hesapları.</p>
      <div className="mt-8">
        <StaffManager staff={staff} photos={photos} staffIdsWithLogin={staffIdsWithLogin} canDelete={admin.role === "owner"} />
      </div>
    </div>
  );
}
