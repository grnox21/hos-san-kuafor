"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useCurrentAdmin } from "@/lib/admin/use-admin";

const STATUS_LABEL: Record<string, string> = {
  pending: "Bekliyor",
  confirmed: "Onaylandı",
  completed: "Tamamlandı",
  cancelled: "İptal",
  no_show: "Gelmedi",
};

const priceFormatter = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 });

type RecentRow = {
  id: string;
  start_at: string;
  status: string;
  customer_name: string | null;
  total_price: number;
  staff_id: string;
};

export default function AdminDashboardPage() {
  const admin = useCurrentAdmin();
  const [todayCount, setTodayCount] = useState<number | null>(null);
  const [weekCount, setWeekCount] = useState<number | null>(null);
  const [recent, setRecent] = useState<RecentRow[]>([]);

  useEffect(() => {
    const supabase = createClient();
    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(todayStart);
    todayEnd.setDate(todayEnd.getDate() + 1);
    const weekEnd = new Date(todayStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    // Exclude in-progress holds (customer still filling in the wizard) from
    // every dashboard number and list — only completed bookings count here.
    let appointmentsQuery = supabase
      .from("appointments")
      .select("id, start_at, status, customer_name, total_price, staff_id")
      .is("hold_expires_at", null)
      .order("start_at", { ascending: false })
      .limit(8);

    if (admin.role === "staff" && admin.staffId) {
      appointmentsQuery = appointmentsQuery.eq("staff_id", admin.staffId);
    }

    Promise.all([
      (admin.role === "staff" && admin.staffId
        ? supabase.from("appointments").select("id", { count: "exact", head: true }).eq("staff_id", admin.staffId)
        : supabase.from("appointments").select("id", { count: "exact", head: true })
      )
        .is("hold_expires_at", null)
        .gte("start_at", todayStart.toISOString())
        .lt("start_at", todayEnd.toISOString()),
      (admin.role === "staff" && admin.staffId
        ? supabase.from("appointments").select("id", { count: "exact", head: true }).eq("staff_id", admin.staffId)
        : supabase.from("appointments").select("id", { count: "exact", head: true })
      )
        .is("hold_expires_at", null)
        .gte("start_at", todayStart.toISOString())
        .lt("start_at", weekEnd.toISOString()),
      appointmentsQuery,
    ]).then(([{ count: t }, { count: w }, { data: r }]) => {
      setTodayCount(t ?? 0);
      setWeekCount(w ?? 0);
      setRecent(r ?? []);
    });
  }, [admin.role, admin.staffId]);

  return (
    <div className="max-w-5xl">
      <h1 className="font-display text-2xl text-neutral-900">Merhaba, {admin.staffName ?? admin.email}</h1>
      <p className="mt-1 text-sm text-neutral-500">Stüdyonuzun genel durumu.</p>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-md border border-neutral-200 bg-white p-5">
          <p className="text-xs uppercase tracking-wide text-neutral-400">Bugünkü Randevular</p>
          <p className="mt-2 text-3xl font-display text-neutral-900">{todayCount ?? 0}</p>
        </div>
        <div className="rounded-md border border-neutral-200 bg-white p-5">
          <p className="text-xs uppercase tracking-wide text-neutral-400">Bu Hafta</p>
          <p className="mt-2 text-3xl font-display text-neutral-900">{weekCount ?? 0}</p>
        </div>
        {admin.role === "owner" && (
          <Link
            href="/admin/report"
            className="rounded-md border border-neutral-200 bg-white p-5 transition-colors hover:border-neutral-400"
          >
            <p className="text-xs uppercase tracking-wide text-neutral-400">Ciro Raporu</p>
            <p className="mt-2 text-sm text-neutral-600">Detaylı raporu görüntüle →</p>
          </Link>
        )}
      </div>

      <div className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-neutral-700">Son Randevular</h2>
          <Link href="/admin/appointments" className="text-xs text-neutral-500 hover:text-neutral-900">
            Tümünü gör →
          </Link>
        </div>
        <div className="mt-3 overflow-hidden rounded-md border border-neutral-200 bg-white">
          {recent.length === 0 ? (
            <p className="p-6 text-sm text-neutral-500">Henüz randevu yok.</p>
          ) : (
            <table className="w-full text-sm">
              <tbody>
                {recent.map((row) => (
                  <tr key={row.id} className="border-b border-neutral-100 last:border-0">
                    <td className="px-4 py-3 text-neutral-900">{row.customer_name ?? "—"}</td>
                    <td className="px-4 py-3 text-neutral-500">
                      {new Date(row.start_at).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })}
                    </td>
                    <td className="px-4 py-3 text-neutral-500">{STATUS_LABEL[row.status] ?? row.status}</td>
                    <td className="px-4 py-3 text-right text-neutral-900">{priceFormatter.format(Number(row.total_price))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
