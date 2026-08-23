"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRequireRole } from "@/lib/admin/use-admin";
import { CustomersTable } from "@/components/admin/customers-table";
import type { Customer } from "@/lib/supabase/types";

export default function CustomersPage() {
  const admin = useRequireRole(["owner", "admin"]);
  const [customers, setCustomers] = useState<(Customer & { appointmentCount: number })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      supabase.from("customers").select("*").order("created_at", { ascending: false }),
      supabase.from("appointments").select("customer_id"),
    ]).then(([{ data: cs }, { data: appointments }]) => {
      const counts = new Map<string, number>();
      for (const a of appointments ?? []) {
        if (!a.customer_id) continue;
        counts.set(a.customer_id, (counts.get(a.customer_id) ?? 0) + 1);
      }
      setCustomers((cs ?? []).map((c) => ({ ...c, appointmentCount: counts.get(c.id) ?? 0 })));
      setLoading(false);
    });
  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">Müşteriler</h1>
      <p className="mt-1 text-sm text-neutral-500">Kayıtlı müşteriler ve randevu geçmişleri.</p>
      <div className="mt-8">
        {/* CustomersTable seeds local state from `customers` on mount — must not render before the fetch resolves. */}
        {!loading && <CustomersTable customers={customers} canDelete={admin.role === "owner"} />}
      </div>
    </div>
  );
}
