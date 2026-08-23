"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { AdminRole } from "@/lib/supabase/types";

export type CurrentAdmin = {
  userId: string;
  email: string | null;
  role: AdminRole;
  staffId: string | null;
  staffName: string | null;
};

/**
 * Client-side session check — the PHP backend's /api/endpoints/auth_me.php
 * resolves role/staffId/staffName from admin_users server-side in one call
 * (based on the PHP session cookie), so there's nothing further to look up
 * here. This is a UX guard, not the security boundary: every admin_users
 * check that matters is re-enforced by hostinger-backend/api/table.php's
 * per-table permission map regardless of what this hook decides.
 */
async function resolveCurrentAdmin(): Promise<CurrentAdmin | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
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
