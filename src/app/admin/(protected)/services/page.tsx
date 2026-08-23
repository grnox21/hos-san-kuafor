"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRequireRole } from "@/lib/admin/use-admin";
import { ServicesManager } from "@/components/admin/services-manager";
import type { Service } from "@/lib/supabase/types";

export default function ServicesPage() {
  const admin = useRequireRole(["owner", "admin"]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    createClient()
      .from("services")
      .select("*")
      .order("sort_order")
      .then(({ data }) => {
        setServices(data ?? []);
        setLoading(false);
      });
  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">Hizmetler</h1>
      <p className="mt-1 text-sm text-neutral-500">Fiyat, süre ve görünürlüğü buradan yönetin.</p>
      <div className="mt-8">
        {/* ServicesManager seeds its local item list from `services` on mount — must not render before the fetch resolves. */}
        {!loading && <ServicesManager services={services} canDelete={admin.role === "owner"} />}
      </div>
    </div>
  );
}
