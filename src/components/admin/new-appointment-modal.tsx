"use client";

import { useMemo, useState } from "react";
import { X, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Service, StaffMember } from "@/lib/supabase/types";
import type { ActionResult } from "@/lib/admin/action-result";
import { createAdminAppointment } from "@/lib/admin/actions/appointments";
import { cn } from "@/lib/utils";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function NewAppointmentModal({
  staff,
  services,
  onClose,
  onCreated,
}: {
  staff: StaffMember[];
  services: Service[];
  onClose: () => void;
  onCreated: (result: ActionResult<unknown>) => void;
}) {
  const [staffId, setStaffId] = useState(staff[0]?.id ?? "");
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [date, setDate] = useState(todayIso());
  const [slots, setSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slot, setSlot] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notify, setNotify] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalDuration = useMemo(
    () => services.filter((s) => serviceIds.includes(s.id)).reduce((sum, s) => sum + s.duration_minutes, 0),
    [services, serviceIds],
  );

  async function loadSlots(forStaff: string, forDate: string) {
    if (!forStaff || totalDuration <= 0) return;
    setSlotsLoading(true);
    setSlot(null);
    const supabase = createClient();
    const { data } = await supabase.rpc("get_available_slots", {
      p_staff_id: forStaff,
      p_date: forDate,
      p_duration_minutes: totalDuration,
    });
    setSlots((data ?? []).map((r) => r.slot_start));
    setSlotsLoading(false);
  }

  function toggleService(id: string) {
    const next = serviceIds.includes(id) ? serviceIds.filter((x) => x !== id) : [...serviceIds, id];
    setServiceIds(next);
    setSlots([]);
    setSlot(null);
  }

  async function submit() {
    if (!staffId || serviceIds.length === 0 || !slot || name.trim().length < 2 || phone.trim().length < 7) {
      setError("Lütfen tüm zorunlu alanları doldurun ve bir saat seçin.");
      return;
    }
    setSubmitting(true);
    setError(null);
    const result = await createAdminAppointment({
      staffId,
      serviceIds,
      startAt: slot,
      customerName: name.trim(),
      customerPhone: phone.trim(),
      customerEmail: null,
      note: null,
      notifyCustomer: notify,
    });
    setSubmitting(false);
    onCreated(result);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-md bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-lg text-neutral-900">Yeni Randevu</h2>
          <button onClick={onClose} aria-label="Kapat">
            <X className="h-5 w-5 text-neutral-400" strokeWidth={1.5} />
          </button>
        </div>

        <label className="mb-1 block text-xs font-medium text-neutral-600">Uzman</label>
        <select
          value={staffId}
          onChange={(e) => {
            setStaffId(e.target.value);
            void loadSlots(e.target.value, date);
          }}
          className="mb-4 h-10 w-full rounded-md border border-neutral-300 px-3 text-sm"
        >
          {staff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <label className="mb-1 block text-xs font-medium text-neutral-600">Hizmetler</label>
        <div className="mb-4 flex flex-wrap gap-2">
          {services.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => toggleService(s.id)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs",
                serviceIds.includes(s.id) ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300 text-neutral-600",
              )}
            >
              {s.name}
            </button>
          ))}
        </div>

        <label className="mb-1 block text-xs font-medium text-neutral-600">Tarih</label>
        <input
          type="date"
          min={todayIso()}
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            void loadSlots(staffId, e.target.value);
          }}
          className="mb-4 h-10 w-full max-w-[180px] rounded-md border border-neutral-300 px-3 text-sm"
        />

        <label className="mb-1 block text-xs font-medium text-neutral-600">Saat</label>
        <div className="mb-4 flex flex-wrap gap-2">
          {slotsLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-neutral-400" />
          ) : slots.length === 0 ? (
            <p className="text-xs text-neutral-400">Hizmet ve tarih seçince uygun saatler görünecek.</p>
          ) : (
            slots.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSlot(s)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs",
                  slot === s ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300 text-neutral-600",
                )}
              >
                {new Date(s).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}
              </button>
            ))
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-600">Ad Soyad</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="h-10 w-full rounded-md border border-neutral-300 px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-neutral-600">Telefon</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="h-10 w-full rounded-md border border-neutral-300 px-3 text-sm" />
          </div>
        </div>

        <label className="mt-4 flex items-center gap-2 text-xs text-neutral-600">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Müşteriye bildirim gönder
        </label>

        {error && <p className="mt-3 text-xs text-red-600">{error}</p>}

        <button
          onClick={submit}
          disabled={submitting}
          className="mt-6 flex h-11 w-full items-center justify-center gap-2 rounded-md bg-neutral-900 text-sm text-white disabled:opacity-50"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />} Randevu Oluştur
        </button>
      </div>
    </div>
  );
}
