"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { AdminRole, Appointment, AppointmentStatus, Service, StaffMember } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";
import { Notice } from "@/components/admin/notice";
import type { ActionResult } from "@/lib/admin/action-result";
import {
  deleteAppointment,
  deletePastAppointments,
  rescheduleAppointment,
  updateAppointmentStatus,
} from "@/lib/admin/actions/appointments";
import { NewAppointmentModal } from "@/components/admin/new-appointment-modal";

const STATUS_OPTIONS: { value: AppointmentStatus | "all"; label: string }[] = [
  { value: "all", label: "Tümü" },
  { value: "pending", label: "Bekliyor" },
  { value: "confirmed", label: "Onaylandı" },
  { value: "completed", label: "Tamamlandı" },
  { value: "cancelled", label: "İptal" },
  { value: "no_show", label: "Gelmedi" },
];

const STATUS_STYLES: Record<AppointmentStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-blue-100 text-blue-800",
  completed: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-neutral-200 text-neutral-600",
  no_show: "bg-red-100 text-red-700",
};

function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function AppointmentsTable({
  role,
  staffId,
  staff,
  services,
}: {
  role: AdminRole;
  staffId: string | null;
  staff: StaffMember[];
  services: Service[];
}) {
  const [rows, setRows] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const [status, setStatus] = useState<AppointmentStatus | "all">("all");
  const [staffFilter, setStaffFilter] = useState<string | "all">(role === "staff" ? (staffId ?? "all") : "all");
  const [notice, setNotice] = useState<ActionResult<unknown> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [reschedulingId, setReschedulingId] = useState<string | null>(null);
  const [rescheduleValue, setRescheduleValue] = useState("");
  // Bumped after a mutation to re-trigger the fetch effect below without
  // calling setState from inside a function invoked by the effect itself.
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let ignore = false;
    void (async () => {
      setLoading(true);
      const supabase = createClient();
      // Exclude in-progress holds (customer still filling in the wizard) —
      // admins only need to see bookings that were actually completed.
      let query = supabase
        .from("appointments")
        .select("*")
        .is("hold_expires_at", null)
        .order("start_at", { ascending: false })
        .limit(150);

      if (status !== "all") query = query.eq("status", status);
      if (staffFilter !== "all") query = query.eq("staff_id", staffFilter);
      const q = debouncedSearch.trim().replace(/[,%]/g, "");
      if (q) query = query.or(`customer_name.ilike.%${q}%,customer_phone.ilike.%${q}%`);

      const { data } = await query;
      if (ignore) return;
      setRows(data ?? []);
      setLoading(false);
    })();
    return () => {
      ignore = true;
    };
  }, [status, staffFilter, debouncedSearch, reloadToken]);

  function load() {
    setReloadToken((t) => t + 1);
  }

  async function act(fn: () => Promise<ActionResult<unknown>>) {
    const result = await fn();
    setNotice(result);
    if (result.ok) load();
  }

  return (
    <div>
      <Notice result={notice} onDismiss={() => setNotice(null)} />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="İsim veya telefon ile ara…"
          className="h-10 w-full max-w-xs rounded-md border border-neutral-300 bg-white px-3 text-sm focus:border-neutral-900 focus:outline-none"
        />
        <div className="flex gap-2">
          {role === "owner" && (
            <button
              onClick={() =>
                confirm("Geçmiş tüm randevular kalıcı olarak silinsin mi?") && act(deletePastAppointments)
              }
              className="flex h-10 items-center gap-2 rounded-md border border-neutral-300 px-3 text-sm text-neutral-600 hover:border-red-400 hover:text-red-600"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.5} /> Geçmişi Temizle
            </button>
          )}
          <button
            onClick={() => setModalOpen(true)}
            className="flex h-10 items-center gap-2 rounded-md bg-neutral-900 px-4 text-sm text-white hover:opacity-90"
          >
            <Plus className="h-4 w-4" strokeWidth={1.5} /> Yeni Randevu
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setStatus(opt.value)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs transition-colors",
              status === opt.value ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300 text-neutral-600",
            )}
          >
            {opt.label}
          </button>
        ))}
        {role !== "staff" && staff.length > 0 && (
          <>
            <span className="mx-1 h-5 w-px bg-neutral-200" />
            <button
              onClick={() => setStaffFilter("all")}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs",
                staffFilter === "all" ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300 text-neutral-600",
              )}
            >
              Tüm Ekip
            </button>
            {staff.map((s) => (
              <button
                key={s.id}
                onClick={() => setStaffFilter(s.id)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs",
                  staffFilter === s.id ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300 text-neutral-600",
                )}
              >
                {s.name}
              </button>
            ))}
          </>
        )}
      </div>

      <div className="mt-5 overflow-x-auto rounded-md border border-neutral-200 bg-white">
        {loading ? (
          <div className="flex items-center gap-2 p-8 text-sm text-neutral-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Yükleniyor…
          </div>
        ) : rows.length === 0 ? (
          <p className="p-8 text-sm text-neutral-500">Kayıt bulunamadı.</p>
        ) : (
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-left text-xs uppercase tracking-wide text-neutral-400">
                <th className="px-4 py-3 font-medium">Müşteri</th>
                <th className="px-4 py-3 font-medium">Tarih</th>
                <th className="px-4 py-3 font-medium">Durum</th>
                <th className="px-4 py-3 font-medium text-right">Tutar</th>
                <th className="px-4 py-3 font-medium text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-neutral-100 align-top last:border-0">
                  <td className="px-4 py-3">
                    <p className="text-neutral-900">{row.customer_name ?? "—"}</p>
                    <p className="text-xs text-neutral-500">{row.customer_phone ?? "—"}</p>
                  </td>
                  <td className="px-4 py-3 text-neutral-600">
                    {reschedulingId === row.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="datetime-local"
                          value={rescheduleValue}
                          onChange={(e) => setRescheduleValue(e.target.value)}
                          className="h-9 rounded border border-neutral-300 px-2 text-xs"
                        />
                        <button
                          onClick={() =>
                            act(() =>
                              rescheduleAppointment(row.id, new Date(rescheduleValue).toISOString(), row.total_duration_minutes),
                            ).then(() => setReschedulingId(null))
                          }
                          className="text-xs font-medium text-emerald-700"
                        >
                          Kaydet
                        </button>
                        <button onClick={() => setReschedulingId(null)} className="text-xs text-neutral-400">
                          Vazgeç
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setReschedulingId(row.id);
                          setRescheduleValue(row.start_at.slice(0, 16));
                        }}
                        className="hover:text-neutral-900 hover:underline"
                      >
                        {new Date(row.start_at).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })}
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium", STATUS_STYLES[row.status])}>
                      {STATUS_OPTIONS.find((o) => o.value === row.status)?.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-neutral-900">
                    {new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(
                      Number(row.total_price),
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-2 text-xs">
                      {row.status !== "completed" && (
                        <button onClick={() => act(() => updateAppointmentStatus(row.id, "completed"))} className="text-emerald-700 hover:underline">
                          Tamamlandı
                        </button>
                      )}
                      {row.status !== "no_show" && (
                        <button onClick={() => act(() => updateAppointmentStatus(row.id, "no_show"))} className="text-amber-700 hover:underline">
                          Gelmedi
                        </button>
                      )}
                      {row.status !== "cancelled" && (
                        <button onClick={() => act(() => updateAppointmentStatus(row.id, "cancelled"))} className="text-neutral-500 hover:underline">
                          İptal
                        </button>
                      )}
                      {role === "owner" && (
                        <button
                          onClick={() => confirm("Bu randevu kalıcı olarak silinsin mi?") && act(() => deleteAppointment(row.id))}
                          className="text-red-600 hover:underline"
                        >
                          Sil
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modalOpen && (
        <NewAppointmentModal
          staff={staff}
          services={services}
          onClose={() => setModalOpen(false)}
          onCreated={(result) => {
            setNotice(result);
            setModalOpen(false);
            if (result.ok) void load();
          }}
        />
      )}
    </div>
  );
}
