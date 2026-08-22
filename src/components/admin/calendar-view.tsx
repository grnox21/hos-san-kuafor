"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { AdminRole, Appointment, StaffMember } from "@/lib/supabase/types";
import { updateAppointmentStatus } from "@/lib/admin/actions/appointments";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  confirmed: "bg-blue-100 text-blue-800 border-blue-200",
  completed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  cancelled: "bg-neutral-100 text-neutral-500 border-neutral-200 line-through",
  no_show: "bg-red-100 text-red-700 border-red-200",
};

function startOfWeek(d: Date) {
  const date = new Date(d);
  const day = (date.getDay() + 6) % 7; // Monday = 0
  date.setDate(date.getDate() - day);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function CalendarView({
  staff,
  role,
  staffId,
}: {
  staff: StaffMember[];
  role: AdminRole;
  staffId: string | null;
}) {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [staffFilter, setStaffFilter] = useState<string>(role === "staff" ? (staffId ?? "all") : "all");
  const [rows, setRows] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  }), [weekStart]);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      const supabase = createClient();
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);
      let query = supabase
        .from("appointments")
        .select("*")
        .is("hold_expires_at", null)
        .gte("start_at", weekStart.toISOString())
        .lt("start_at", weekEnd.toISOString())
        .order("start_at");
      if (staffFilter !== "all") query = query.eq("staff_id", staffFilter);
      const { data } = await query;
      setRows(data ?? []);
      setLoading(false);
    })();
  }, [weekStart, staffFilter]);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => setWeekStart((d) => { const n = new Date(d); n.setDate(n.getDate() - 7); return n; })} className="rounded-md border border-neutral-300 p-1.5">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button onClick={() => setWeekStart(startOfWeek(new Date()))} className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs">
            Bugün
          </button>
          <button onClick={() => setWeekStart((d) => { const n = new Date(d); n.setDate(n.getDate() + 7); return n; })} className="rounded-md border border-neutral-300 p-1.5">
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="ml-2 text-sm text-neutral-600">
            {days[0].toLocaleDateString("tr-TR", { day: "numeric", month: "long" })} – {days[6].toLocaleDateString("tr-TR", { day: "numeric", month: "long" })}
          </span>
        </div>
        {role !== "staff" && staff.length > 0 && (
          <select value={staffFilter} onChange={(e) => setStaffFilter(e.target.value)} className="h-9 rounded-md border border-neutral-300 px-2 text-xs">
            <option value="all">Tüm Ekip</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-neutral-500">Yükleniyor…</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {days.map((day) => {
            const dayRows = rows.filter((r) => new Date(r.start_at).toDateString() === day.toDateString());
            const isToday = day.toDateString() === new Date().toDateString();
            return (
              <div key={day.toISOString()} className={cn("rounded-md border bg-white p-3", isToday ? "border-neutral-900" : "border-neutral-200")}>
                <p className="text-xs font-medium text-neutral-500">
                  {day.toLocaleDateString("tr-TR", { weekday: "short", day: "numeric" })}
                </p>
                <div className="mt-2 space-y-1.5">
                  {dayRows.length === 0 && <p className="text-[11px] text-neutral-300">—</p>}
                  {dayRows.map((r) => (
                    <button
                      key={r.id}
                      onClick={async () => {
                        const next = r.status === "completed" ? "confirmed" : "completed";
                        await updateAppointmentStatus(r.id, next);
                        setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: next } : x)));
                      }}
                      className={cn("block w-full rounded border px-2 py-1 text-left text-[11px]", STATUS_STYLES[r.status])}
                      title="Durumu değiştirmek için tıklayın"
                    >
                      <span className="font-medium">{new Date(r.start_at).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</span>{" "}
                      {r.customer_name ?? "—"}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
