"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { AdminRole } from "@/lib/supabase/types";

export type CurrentAdmin = {
  userId: string;
  email: string | null;
  role: AdminRole;
  staffId: string | null;
  staffName: string | null;
};

/**
 * Client-side twin of the old `requireAdmin()` / `getCurrentAdmin()`
 * (`@/lib/admin/auth`, which needed the cookie-bound server client — no
 * server exists in a static export). Resolves the signed-in admin's role
 * from `admin_users` the same way; still backed by the same RLS policies,
 * so this is a UX guard, not the security boundary — the database enforces
 * that regardless of what this hook decides.
 */
async function resolveCurrentAdmin(): Promise<CurrentAdmin | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = createClient();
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

const AdminContext = createContext<CurrentAdmin | null>(null);

/**
 * Wraps `/admin/(protected)` — resolves the session client-side, redirects
 * to login if there isn't one, and hands the resolved admin down via
 * context so every page can read `role`/`staffName` without re-fetching.
 */
export function AdminAuthGuard({
  allowed,
  children,
}: {
  allowed?: AdminRole[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [state, setState] = useState<{ admin: CurrentAdmin | null; loading: boolean }>({
    admin: null,
    loading: true,
  });

  useEffect(() => {
    let cancelled = false;
    resolveCurrentAdmin().then((admin) => {
      if (cancelled) return;
      if (!admin) {
        router.replace("/admin/login");
        return;
      }
      if (allowed && !allowed.includes(admin.role)) {
        router.replace("/admin");
        return;
      }
      setState({ admin, loading: false });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- allowed is a fresh array each render; only re-run on mount.
  }, []);

  if (state.loading || !state.admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50 text-sm text-neutral-400">
        Yükleniyor…
      </div>
    );
  }

  return <AdminContext.Provider value={state.admin}>{children}</AdminContext.Provider>;
}

/** Read the current admin inside any page/component under the guard above. */
export function useCurrentAdmin(): CurrentAdmin {
  const admin = useContext(AdminContext);
  if (!admin) {
    throw new Error("useCurrentAdmin() must be used within AdminAuthGuard.");
  }
  return admin;
}

/**
 * Per-page role gate — AdminAuthGuard only checks "is this an admin at
 * all" (shared across every `/admin/(protected)` page), so pages that need
 * a stricter role (e.g. owner-only) enforce it themselves with this. Sends
 * anyone without the role back to the dashboard; RLS still backs this up.
 */
export function useRequireRole(allowed: AdminRole[]): CurrentAdmin {
  const admin = useCurrentAdmin();
  const router = useRouter();

  useEffect(() => {
    if (!allowed.includes(admin.role)) router.replace("/admin");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- allowed is a fresh array each render; role is what matters.
  }, [admin.role]);

  return admin;
}
