import { requireAdmin } from "@/lib/admin/auth";
import { AdminShell } from "@/components/admin/shell";

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();

  return (
    <AdminShell role={admin.role} name={admin.staffName ?? admin.email ?? "Yönetici"}>
      {children}
    </AdminShell>
  );
}
