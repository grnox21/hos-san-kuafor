import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { CustomersTable } from "@/components/admin/customers-table";

export const metadata: Metadata = { title: "Müşteriler" };

export default async function CustomersPage() {
  const admin = await requireAdmin(["owner", "admin"]);
  const supabase = await createClient();
  const [{ data: customers }, { data: appointments }] = await Promise.all([
    supabase.from("customers").select("*").order("created_at", { ascending: false }),
    supabase.from("appointments").select("customer_id"),
  ]);

  const counts = new Map<string, number>();
  for (const a of appointments ?? []) {
    if (!a.customer_id) continue;
    counts.set(a.customer_id, (counts.get(a.customer_id) ?? 0) + 1);
  }

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">Müşteriler</h1>
      <p className="mt-1 text-sm text-neutral-500">Kayıtlı müşteriler ve randevu geçmişleri.</p>
      <div className="mt-8">
        <CustomersTable
          customers={(customers ?? []).map((c) => ({ ...c, appointmentCount: counts.get(c.id) ?? 0 }))}
          canDelete={admin.role === "owner"}
        />
      </div>
    </div>
  );
}
