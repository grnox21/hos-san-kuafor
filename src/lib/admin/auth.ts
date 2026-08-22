import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { AdminRole } from "@/lib/supabase/types";

export type CurrentAdmin = {
  userId: string;
  email: string | null;
  role: AdminRole;
  staffId: string | null;
  staffName: string | null;
};

/** Resolves the signed-in admin's role from `admin_users`, or null if not an admin. */
export async function getCurrentAdmin(): Promise<CurrentAdmin | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: adminRow } = await supabase
    .from("admin_users")
    .select("role, staff_id")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (!adminRow) return null;

  let staffName: string | null = null;
  if (adminRow.staff_id) {
    const { data: staffRow } = await supabase
      .from("staff_members")
      .select("name")
      .eq("id", adminRow.staff_id)
      .maybeSingle();
    staffName = staffRow?.name ?? null;
  }

  return {
    userId: user.id,
    email: user.email ?? null,
    role: adminRow.role,
    staffId: adminRow.staff_id,
    staffName,
  };
}

/** Redirects to login (no session) or the dashboard (wrong role) unless satisfied. */
export async function requireAdmin(allowed?: AdminRole[]): Promise<CurrentAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  if (allowed && !allowed.includes(admin.role)) redirect("/admin");
  return admin;
}
