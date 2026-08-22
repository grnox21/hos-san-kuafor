"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const priceFormatter = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 });

type Row = { staff_id: string; staff_name: string; appointment_count: number; revenue: number };
type Preset = "this_month" | "last_month" | "this_year" | "custom";

function monthRange(offset: number) {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const to = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export function ReportView() {
  const [preset, setPreset] = useState<Preset>("this_month");
  // Only meaningful (and editable) when preset === "custom".
  const [customRange, setCustomRange] = useState(monthRange(0));
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Derived purely from `preset` (and, for "custom", from customRange) —
  // computed during render instead of synced via an effect.
  const { from, to } =
    preset === "this_month"
      ? monthRange(0)
      : preset === "last_month"
        ? monthRange(-1)
        : preset === "this_year"
          ? { from: `${new Date().getFullYear()}-01-01`, to: `${new Date().getFullYear()}-12-31` }
          : customRange;

  useEffect(() => {
    void (async () => {
      setLoading(true);
      setError(null);
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc("get_staff_report", { p_from: from, p_to: to });
      if (rpcError) setError("Rapor yüklenemedi.");
      setRows((data as Row[]) ?? []);
      setLoading(false);
    })();
  }, [from, to]);

  const total = rows.reduce((sum, r) => sum + Number(r.revenue), 0);

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">
        {([
          ["this_month", "Bu Ay"],
          ["last_month", "Geçen Ay"],
          ["this_year", "Bu Yıl"],
          ["custom", "Özel"],
        ] as [Preset, string][]).map(([value, label]) => (
          <button
            key={value}
            onClick={() => setPreset(value)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs",
              preset === value ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300 text-neutral-600",
            )}
          >
            {label}
          </button>
        ))}
        {preset === "custom" && (
          <>
            <input
              type="date"
              value={customRange.from}
              onChange={(e) => setCustomRange((r) => ({ ...r, from: e.target.value }))}
              className="h-8 rounded border border-neutral-300 px-2 text-xs"
            />
            <input
              type="date"
              value={customRange.to}
              onChange={(e) => setCustomRange((r) => ({ ...r, to: e.target.value }))}
              className="h-8 rounded border border-neutral-300 px-2 text-xs"
            />
          </>
        )}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-md border border-neutral-200 bg-white">
        {loading ? (
          <p className="p-6 text-sm text-neutral-500">Yükleniyor…</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-left text-xs uppercase tracking-wide text-neutral-400">
                <th className="px-4 py-3 font-medium">Ekip Üyesi</th>
                <th className="px-4 py-3 font-medium">Randevu</th>
                <th className="px-4 py-3 font-medium text-right">Ciro</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.staff_id} className="border-b border-neutral-100 last:border-0">
                  <td className="px-4 py-3 text-neutral-900">{row.staff_name}</td>
                  <td className="px-4 py-3 text-neutral-600">{row.appointment_count}</td>
                  <td className="px-4 py-3 text-right text-neutral-900">{priceFormatter.format(Number(row.revenue))}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="px-4 py-3 font-medium text-neutral-900">Toplam</td>
                <td />
                <td className="px-4 py-3 text-right font-medium text-neutral-900">{priceFormatter.format(total)}</td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>
    </div>
  );
}
