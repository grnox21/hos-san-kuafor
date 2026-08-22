import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { ServicesManager } from "@/components/admin/services-manager";

export const metadata: Metadata = { title: "Hizmetler" };

export default async function ServicesPage() {
  const admin = await requireAdmin(["owner", "admin"]);
  const supabase = await createClient();
  const { data } = await supabase.from("services").select("*").order("sort_order");

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">Hizmetler</h1>
      <p className="mt-1 text-sm text-neutral-500">Fiyat, süre ve görünürlüğü buradan yönetin.</p>
      <div className="mt-8">
        <ServicesManager services={data ?? []} canDelete={admin.role === "owner"} />
      </div>
    </div>
  );
}
