"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { BreakTime, StaffMember, WorkingHour } from "@/lib/supabase/types";
import type { ActionResult } from "@/lib/admin/action-result";
import { addBreakTime, deleteBreakTime, saveWorkingHours, type WorkingHourInput } from "@/lib/admin/actions/hours";
import { Notice } from "@/components/admin/notice";

const WEEKDAYS = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];

function buildInitialRows(hours: WorkingHour[], staffId: string): WorkingHourInput[] {
  return Array.from({ length: 7 }, (_, weekday) => {
    const existing = hours.find((h) => h.staff_id === staffId && h.weekday === weekday);
    return {
      weekday,
      isClosed: existing?.is_closed ?? true,
      startTime: existing?.start_time ?? "09:00",
      endTime: existing?.end_time ?? "18:00",
    };
  });
}

/** Keyed by staffId from the parent, so switching staff remounts this and
 * re-derives `rows` fresh — no effect needed to keep it in sync. */
function StaffWeekEditor({
  staffId,
  hours,
  breaks,
  canEdit,
  onNotice,
}: {
  staffId: string;
  hours: WorkingHour[];
  breaks: BreakTime[];
  canEdit: boolean;
  onNotice: (result: ActionResult<unknown>) => void;
}) {
  const [rows, setRows] = useState<WorkingHourInput[]>(() => buildInitialRows(hours, staffId));
  const [saving, setSaving] = useState(false);
  const staffBreaks = breaks.filter((b) => b.staff_id === staffId);
  const [newBreak, setNewBreak] = useState({ weekday: 1, start: "13:00", end: "13:30" });

  async function save() {
    setSaving(true);
    const result = await saveWorkingHours(staffId, rows);
    setSaving(false);
    onNotice(result);
    if (result.ok) window.location.reload();
  }

  return (
    <div>
      <div className="overflow-hidden rounded-md border border-neutral-200 bg-white">
        <table className="w-full text-sm">
          <tbody>
            {rows.map((row, i) => (
              <tr key={row.weekday} className="border-b border-neutral-100 last:border-0">
                <td className="px-4 py-3 font-medium text-neutral-900">{WEEKDAYS[row.weekday]}</td>
                <td className="px-4 py-3">
                  <label className="flex items-center gap-2 text-xs text-neutral-600">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={!row.isClosed}
                      onChange={(e) => {
                        const next = [...rows];
                        next[i] = { ...row, isClosed: !e.target.checked };
                        setRows(next);
                      }}
                    />
                    Açık
                  </label>
                </td>
                <td className="px-4 py-3">
                  {!row.isClosed && (
                    <div className="flex items-center gap-2">
                      <input
                        type="time"
                        disabled={!canEdit}
                        value={row.startTime ?? ""}
                        onChange={(e) => {
                          const next = [...rows];
                          next[i] = { ...row, startTime: e.target.value };
                          setRows(next);
                        }}
                        className="h-9 rounded border border-neutral-300 px-2 text-xs"
                      />
                      <span className="text-neutral-400">–</span>
                      <input
                        type="time"
                        disabled={!canEdit}
                        value={row.endTime ?? ""}
                        onChange={(e) => {
                          const next = [...rows];
                          next[i] = { ...row, endTime: e.target.value };
                          setRows(next);
                        }}
                        className="h-9 rounded border border-neutral-300 px-2 text-xs"
                      />
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {canEdit && (
        <button
          onClick={save}
          disabled={saving}
          className="mt-4 h-10 rounded-md bg-neutral-900 px-4 text-sm text-white disabled:opacity-50"
        >
          {saving ? "Kaydediliyor…" : "Saatleri Kaydet"}
        </button>
      )}

      <h2 className="mt-10 text-sm font-medium text-neutral-700">Molalar</h2>
      <div className="mt-3 space-y-2">
        {staffBreaks.map((b) => (
          <div key={b.id} className="flex items-center justify-between rounded-md border border-neutral-200 bg-white px-4 py-2 text-sm">
            <span>
              {WEEKDAYS[b.weekday]}: {b.start_time.slice(0, 5)} – {b.end_time.slice(0, 5)}
            </span>
            {canEdit && (
              <button
                onClick={async () => {
                  const result = await deleteBreakTime(b.id);
                  onNotice(result);
                  if (result.ok) window.location.reload();
                }}
                className="text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
      </div>

      {canEdit && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <select
            value={newBreak.weekday}
            onChange={(e) => setNewBreak({ ...newBreak, weekday: Number(e.target.value) })}
            className="h-9 rounded border border-neutral-300 px-2 text-xs"
          >
            {WEEKDAYS.map((d, i) => (
              <option key={d} value={i}>
                {d}
              </option>
            ))}
          </select>
          <input
            type="time"
            value={newBreak.start}
            onChange={(e) => setNewBreak({ ...newBreak, start: e.target.value })}
            className="h-9 rounded border border-neutral-300 px-2 text-xs"
          />
          <input
            type="time"
            value={newBreak.end}
            onChange={(e) => setNewBreak({ ...newBreak, end: e.target.value })}
            className="h-9 rounded border border-neutral-300 px-2 text-xs"
          />
          <button
            onClick={async () => {
              const result = await addBreakTime(staffId, newBreak.weekday, newBreak.start, newBreak.end);
              onNotice(result);
              if (result.ok) window.location.reload();
            }}
            className="flex h-9 items-center gap-1 rounded-md border border-neutral-300 px-3 text-xs text-neutral-700"
          >
            <Plus className="h-3.5 w-3.5" /> Mola Ekle
          </button>
        </div>
      )}
    </div>
  );
}

export function HoursManager({
  staff,
  hours,
  breaks,
  canEdit,
}: {
  staff: StaffMember[];
  hours: WorkingHour[];
  breaks: BreakTime[];
  canEdit: boolean;
}) {
  const [staffId, setStaffId] = useState(staff[0]?.id ?? "");
  const [notice, setNotice] = useState<ActionResult<unknown> | null>(null);

  return (
    <div>
      <Notice result={notice} onDismiss={() => setNotice(null)} />
      {staff.length > 1 && (
        <select
          value={staffId}
          onChange={(e) => setStaffId(e.target.value)}
          className="mb-6 h-10 rounded-md border border-neutral-300 px-3 text-sm"
        >
          {staff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      )}

      {staffId && (
        <StaffWeekEditor key={staffId} staffId={staffId} hours={hours} breaks={breaks} canEdit={canEdit} onNotice={setNotice} />
      )}
    </div>
  );
}
