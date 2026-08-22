import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { ReportView } from "@/components/admin/report-view";

export const metadata: Metadata = { title: "Ciro Raporu" };

export default async function ReportPage() {
  await requireAdmin(["owner"]);
  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">Ciro Raporu</h1>
      <p className="mt-1 text-sm text-neutral-500">Ekip üyesi başına randevu sayısı ve ciro.</p>
      <div className="mt-8">
        <ReportView />
      </div>
    </div>
  );
}
