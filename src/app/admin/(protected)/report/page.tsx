"use client";

import { useRequireRole } from "@/lib/admin/use-admin";
import { ReportView } from "@/components/admin/report-view";

export default function ReportPage() {
  useRequireRole(["owner"]);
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
