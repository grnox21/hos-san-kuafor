"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { BlockedTime, StaffMember } from "@/lib/supabase/types";
import type { ActionResult } from "@/lib/admin/action-result";
import { createBlockedTime, deleteBlockedTime } from "@/lib/admin/actions/blocked-times";
import { Notice } from "@/components/admin/notice";

export function BlockedTimesManager({
  blocked,
  staff,
  canEdit,
}: {
  blocked: BlockedTime[];
  staff: StaffMember[];
  canEdit: boolean;
}) {
  const [notice, setNotice] = useState<ActionResult<unknown> | null>(null);
  const [staffId, setStaffId] = useState<string>("all");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [reason, setReason] = useState("");

  async function handleCreate() {
    if (!start || !end) return;
    const result = await createBlockedTime({
      staffId: staffId === "all" ? null : staffId,
      startAt: new Date(start).toISOString(),
      endAt: new Date(end).toISOString(),
      reason,
    });
    setNotice(result);
    if (result.ok) window.location.reload();
  }

  return (
    <div>
      <Notice result={notice} onDismiss={() => setNotice(null)} />

      {canEdit && (
        <div className="mb-6 rounded-md border border-neutral-200 bg-white p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <select value={staffId} onChange={(e) => setStaffId(e.target.value)} className="h-10 rounded-md border border-neutral-300 px-3 text-sm">
              <option value="all">Tüm Stüdyo</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} className="h-10 rounded-md border border-neutral-300 px-3 text-sm" />
            <input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} className="h-10 rounded-md border border-neutral-300 px-3 text-sm" />
            <input placeholder="Sebep (isteğe bağlı)" value={reason} onChange={(e) => setReason(e.target.value)} className="h-10 rounded-md border border-neutral-300 px-3 text-sm" />
          </div>
          <button onClick={handleCreate} className="mt-3 flex h-9 items-center gap-2 rounded-md bg-neutral-900 px-3 text-sm text-white">
            <Plus className="h-4 w-4" strokeWidth={1.5} /> Ekle
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-md border border-neutral-200 bg-white">
        {blocked.length === 0 ? (
          <p className="p-6 text-sm text-neutral-500">Kapalı zaman yok.</p>
        ) : (
          <table className="w-full text-sm">
            <tbody>
              {blocked.map((b) => (
                <tr key={b.id} className="border-b border-neutral-100 last:border-0">
                  <td className="px-4 py-3 text-neutral-900">
                    {staff.find((s) => s.id === b.staff_id)?.name ?? "Tüm Stüdyo"}
                  </td>
                  <td className="px-4 py-3 text-neutral-600">
                    {new Date(b.start_at).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })} –{" "}
                    {new Date(b.end_at).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })}
                  </td>
                  <td className="px-4 py-3 text-neutral-500">{b.reason ?? "—"}</td>
                  {canEdit && (
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={async () => {
                          const result = await deleteBlockedTime(b.id);
                          setNotice(result);
                          if (result.ok) window.location.reload();
                        }}
                        className="text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
