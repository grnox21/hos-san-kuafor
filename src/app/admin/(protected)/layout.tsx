"use client";

import { AdminAuthGuard, useCurrentAdmin } from "@/lib/admin/use-admin";
import { AdminShell } from "@/components/admin/shell";

function Shell({ children }: { children: React.ReactNode }) {
  const admin = useCurrentAdmin();
  return (
    <AdminShell role={admin.role} name={admin.staffName ?? admin.email ?? "Yönetici"}>
      {children}
    </AdminShell>
  );
}

export default function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminAuthGuard>
      <Shell>{children}</Shell>
    </AdminAuthGuard>
  );
}
