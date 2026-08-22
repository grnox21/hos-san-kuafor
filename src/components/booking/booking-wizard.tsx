"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Loader2, PartyPopper, Timer } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Service, StaffMember } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea, FieldError } from "@/components/ui/input";
import { siteConfig } from "@/lib/site-config";
import { confirmHold, createHold, releaseHold } from "@/lib/booking/actions";

const priceFormatter = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 });

type Step = 1 | 2 | 3 | 4;

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function formatDateLabel(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("tr-TR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function formatTimeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

export function BookingWizard({ services, staff }: { services: Service[]; staff: StaffMember[] }) {
  const [step, setStep] = useState<Step>(1);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [staffId, setStaffId] = useState<string | null>(staff[0]?.id ?? null);
  const [date, setDate] = useState(todayIso());
  const [slots, setSlots] = useState<string[] | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<{ date: string; slot: string } | null>(null);

  // The hold reserves the slot the instant it's picked — before contact
  // info is known — and expires a few minutes later if never confirmed.
  const [holding, setHolding] = useState(false);
  const [holdError, setHoldError] = useState<string | null>(null);
  const [holdAppointmentId, setHoldAppointmentId] = useState<string | null>(null);
  const [holdExpiresAt, setHoldExpiresAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const holdIdRef = useRef<string | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [notify, setNotify] = useState(true);
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const totalDuration = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)).reduce((sum, s) => sum + s.duration_minutes, 0),
    [services, selectedServiceIds],
  );
  const totalPrice = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)).reduce((sum, s) => sum + Number(s.price), 0),
    [services, selectedServiceIds],
  );

  const noStaffAvailable = staff.length === 0 || services.length === 0;

  // Countdown, driven by the wall-clock expiry timestamp. secondsLeft is
  // derived at render time (never desynced); the effect only subscribes to
  // the clock and, in its callback, reacts once the hold has actually
  // expired — never synchronously in the effect body itself.
  const secondsLeft = holdExpiresAt ? Math.max(0, Math.round((holdExpiresAt - now) / 1000)) : null;

  useEffect(() => {
    if (!holdExpiresAt) return;
    const interval = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= holdExpiresAt) {
        // Hold expired without being confirmed — release the UI's grip on
        // it and send the visitor back to pick a (fresh) slot.
        setHoldAppointmentId(null);
        holdIdRef.current = null;
        setHoldExpiresAt(null);
        setSelectedSlot(null);
        setHoldError("Bu randevu için ayrılan süre doldu. Lütfen tekrar bir saat seçin.");
        setStep(3);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [holdExpiresAt]);

  // Best-effort release on unmount (e.g. navigating away mid-flow).
  useEffect(() => {
    return () => {
      if (holdIdRef.current) void releaseHold(holdIdRef.current);
    };
  }, []);

  async function fetchSlots(forDate: string, forStaff: string) {
    setSlotsLoading(true);
    setSelectedSlot(null);
    setSuggestion(null);
    const supabase = createClient();
    const { data } = await supabase.rpc("get_available_slots", {
      p_staff_id: forStaff,
      p_date: forDate,
      p_duration_minutes: totalDuration,
    });
    const found = (data ?? []).map((row) => row.slot_start);
    setSlots(found);
    setSlotsLoading(false);

    if (found.length === 0) {
      void findNearestSuggestion(forDate, forStaff);
    }
  }

  async function findNearestSuggestion(fromDate: string, forStaff: string) {
    const supabase = createClient();
    const start = new Date(`${fromDate}T00:00:00`);
    for (let i = 1; i <= 14; i++) {
      const candidate = new Date(start);
      candidate.setDate(candidate.getDate() + i);
      const iso = candidate.toISOString().slice(0, 10);
      const { data } = await supabase.rpc("get_available_slots", {
        p_staff_id: forStaff,
        p_date: iso,
        p_duration_minutes: totalDuration,
      });
      const found = (data ?? []).map((row) => row.slot_start);
      if (found.length > 0) {
        setSuggestion({ date: iso, slot: found[0] });
        return;
      }
    }
  }

  function toggleService(id: string) {
    setSelectedServiceIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function goToStep3() {
    setStep(3);
    if (staffId) void fetchSlots(date, staffId);
  }

  async function releaseCurrentHold() {
    if (holdIdRef.current) {
      const id = holdIdRef.current;
      holdIdRef.current = null;
      setHoldAppointmentId(null);
      setHoldExpiresAt(null);
      void releaseHold(id);
    }
  }

  async function pickSlot(slot: string) {
    if (!staffId || holding) return;
    setHoldError(null);
    await releaseCurrentHold();
    setSelectedSlot(slot);
    setHolding(true);
    const result = await createHold(staffId, selectedServiceIds, slot);
    setHolding(false);
    if (!result.ok) {
      setSelectedSlot(null);
      setHoldError(result.message);
      if (staffId) void fetchSlots(date, staffId);
      return;
    }
    holdIdRef.current = result.data!.appointmentId;
    setHoldAppointmentId(result.data!.appointmentId);
    setHoldExpiresAt(new Date(result.data!.holdExpiresAt).getTime());
  }

  function validateContact() {
    const next: typeof errors = {};
    if (name.trim().length < 2) next.name = "Ad soyad gerekli.";
    if (!/^[0-9+()\s-]{7,}$/.test(phone.trim())) next.phone = "Geçerli bir telefon numarası girin.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit() {
    if (!validateContact() || !holdAppointmentId) return;
    setSubmitting(true);
    setSubmitError(null);
    const result = await confirmHold({
      appointmentId: holdAppointmentId,
      customerName: name.trim(),
      customerPhone: phone.trim(),
      customerEmail: email.trim() || null,
      note: note.trim() || null,
      notifyCustomer: notify,
    });
    setSubmitting(false);
    if (!result.ok) {
      setSubmitError(result.message);
      if (result.message.includes("süre doldu")) {
        holdIdRef.current = null;
        setHoldAppointmentId(null);
        setHoldExpiresAt(null);
        setSelectedSlot(null);
        setStep(3);
        if (staffId) void fetchSlots(date, staffId);
      }
      return;
    }
    holdIdRef.current = null;
    setSuccess(true);
  }

  if (noStaffAvailable) {
    return (
      <div className="rounded-[2px] border border-hairline bg-paper p-8 text-center">
        <p className="font-display text-xl text-ink">Çevrimiçi randevu yakında aktif olacak</p>
        <p className="mt-3 text-sm text-stone-600">
          Şimdilik randevunuzu telefon veya WhatsApp üzerinden alabiliriz.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button href={`tel:${siteConfig.contact.phone}`} size="sm">
            Bizi Arayın
          </Button>
          <Button href={`https://wa.me/${siteConfig.contact.whatsapp.replace("+", "")}`} size="sm" variant="outline">
            WhatsApp
          </Button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-[2px] border border-hairline bg-paper p-10 text-center"
      >
        <PartyPopper className="mx-auto h-8 w-8 text-ink" strokeWidth={1.25} />
        <p className="mt-4 font-display text-2xl text-ink">Randevunuz alındı</p>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-stone-600">
          {selectedSlot && (
            <>
              {formatDateLabel(selectedSlot.slice(0, 10))} günü saat {formatTimeLabel(selectedSlot)} için
              randevunuz oluşturuldu.
            </>
          )}{" "}
          Onay için kısa süre içinde sizinle iletişime geçeceğiz.
        </p>
      </motion.div>
    );
  }

  const holdMinutes = secondsLeft !== null ? Math.floor(secondsLeft / 60) : null;
  const holdSecs = secondsLeft !== null ? secondsLeft % 60 : null;

  return (
    <div>
      {/* Step indicator */}
      <ol className="mb-10 flex items-center gap-2 text-xs">
        {(["Hizmet", "Uzman", "Saat", "Bilgiler"] as const).map((label, i) => {
          const s = (i + 1) as Step;
          return (
            <li key={label} className="flex flex-1 items-center gap-2">
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px]",
                  step >= s ? "border-ink bg-ink text-ivory" : "border-hairline-strong text-stone-400",
                )}
              >
                {step > s ? <Check className="h-3 w-3" /> : i + 1}
              </span>
              <span className={cn("hidden sm:inline", step >= s ? "text-ink" : "text-stone-400")}>{label}</span>
              {i < 3 && <span className="h-px flex-1 bg-hairline" />}
            </li>
          );
        })}
      </ol>

      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div key="s1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <fieldset>
              <legend className="eyebrow text-stone-600">Hizmet Seçin</legend>
              <div className="mt-4 space-y-3">
                {services.map((service) => {
                  const checked = selectedServiceIds.includes(service.id);
                  return (
                    <label
                      key={service.id}
                      className={cn(
                        "flex cursor-pointer items-center justify-between gap-4 rounded-[2px] border px-5 py-4 transition-colors",
                        checked ? "border-ink bg-ink text-ivory" : "border-hairline-strong hover:border-ink",
                      )}
                    >
                      <span className="flex items-center gap-4">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleService(service.id)}
                          className="sr-only"
                        />
                        <span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                            checked ? "border-ivory bg-ivory text-ink" : "border-stone-400",
                          )}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        <span>
                          <span className="block font-display text-lg">{service.name}</span>
                          <span className={cn("text-xs", checked ? "text-ivory/70" : "text-stone-500")}>
                            {service.duration_minutes} dk
                          </span>
                        </span>
                      </span>
                      <span className="shrink-0 text-sm tabular-nums">{priceFormatter.format(Number(service.price))}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <div className="mt-8 flex justify-end">
              <Button disabled={selectedServiceIds.length === 0} onClick={() => setStep(2)}>
                Devam Et
              </Button>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="s2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <fieldset>
              <legend className="eyebrow text-stone-600">Uzman Seçin</legend>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {staff.map((member) => (
                  <label
                    key={member.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-[2px] border px-5 py-4 transition-colors",
                      staffId === member.id ? "border-ink bg-ink text-ivory" : "border-hairline-strong hover:border-ink",
                    )}
                  >
                    <input
                      type="radio"
                      name="staff"
                      checked={staffId === member.id}
                      onChange={() => setStaffId(member.id)}
                      className="sr-only"
                    />
                    <span>
                      <span className="block font-display text-lg">{member.name}</span>
                      {member.specialty && (
                        <span className={cn("text-xs", staffId === member.id ? "text-ivory/70" : "text-stone-500")}>
                          {member.specialty}
                        </span>
                      )}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-8 flex justify-between">
              <Button variant="ghost" icon={false} onClick={() => setStep(1)}>
                Geri
              </Button>
              <Button disabled={!staffId} onClick={goToStep3}>
                Devam Et
              </Button>
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div key="s3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <Label htmlFor="date">Tarih</Label>
            <Input
              id="date"
              type="date"
              min={todayIso()}
              value={date}
              onChange={(e) => {
                void releaseCurrentHold();
                setDate(e.target.value);
                if (staffId) void fetchSlots(e.target.value, staffId);
              }}
              className="max-w-xs"
            />

            {holdError && (
              <p role="alert" className="mt-3 text-sm text-red-600">
                {holdError}
              </p>
            )}

            <div className="mt-6">
              <span className="eyebrow text-stone-600">Uygun Saatler</span>
              {slotsLoading ? (
                <div className="mt-4 flex items-center gap-2 text-sm text-stone-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Yükleniyor…
                </div>
              ) : slots && slots.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {slots.map((slot) => (
                    <button
                      key={slot}
                      onClick={() => void pickSlot(slot)}
                      disabled={holding}
                      className={cn(
                        "rounded-full border px-4 py-2 text-sm transition-colors disabled:opacity-50",
                        selectedSlot === slot ? "border-ink bg-ink text-ivory" : "border-hairline-strong hover:border-ink",
                      )}
                    >
                      {selectedSlot === slot && holding ? <Loader2 className="inline h-3.5 w-3.5 animate-spin" /> : formatTimeLabel(slot)}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="mt-4 text-sm text-stone-600">
                  Bu tarihte uygun saat yok.
                  {suggestion && (
                    <button
                      onClick={() => {
                        setDate(suggestion.date);
                        setSlots(null);
                        if (staffId) void fetchSlots(suggestion.date, staffId);
                      }}
                      className="link-underline ml-1 font-medium text-ink"
                    >
                      İlk uygun zaman: {formatDateLabel(suggestion.date)}, {formatTimeLabel(suggestion.slot)}
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="mt-8 flex justify-between">
              <Button variant="ghost" icon={false} onClick={() => { void releaseCurrentHold(); setStep(2); }}>
                Geri
              </Button>
              <Button disabled={!selectedSlot || !holdAppointmentId} onClick={() => setStep(4)}>
                Devam Et
              </Button>
            </div>
          </motion.div>
        )}

        {step === 4 && (
          <motion.div key="s4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <div className="mb-8 rounded-[2px] border border-hairline bg-paper p-5 text-sm">
              <div className="flex justify-between">
                <span className="text-stone-600">Toplam süre</span>
                <span>{totalDuration} dk</span>
              </div>
              <div className="mt-1 flex justify-between">
                <span className="text-stone-600">Toplam ücret</span>
                <span>{priceFormatter.format(totalPrice)}</span>
              </div>
              {selectedSlot && (
                <div className="mt-1 flex justify-between">
                  <span className="text-stone-600">Randevu</span>
                  <span>
                    {formatDateLabel(selectedSlot.slice(0, 10))}, {formatTimeLabel(selectedSlot)}
                  </span>
                </div>
              )}
              {secondsLeft !== null && (
                <div
                  className={cn(
                    "mt-3 flex items-center gap-2 rounded-[2px] border px-3 py-2 text-xs",
                    secondsLeft <= 60 ? "border-red-300 bg-red-50 text-red-700" : "border-hairline bg-ivory text-stone-600",
                  )}
                >
                  <Timer className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                  Bu saat sizin için {holdMinutes}:{String(holdSecs).padStart(2, "0")} dakika ayrıldı.
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <Label htmlFor="name">Ad Soyad</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} invalid={!!errors.name} />
                <FieldError>{errors.name}</FieldError>
              </div>
              <div>
                <Label htmlFor="phone">Telefon</Label>
                <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} invalid={!!errors.phone} placeholder="05XX XXX XX XX" />
                <FieldError>{errors.phone}</FieldError>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="email">E-posta (isteğe bağlı)</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="note">Not (isteğe bağlı)</Label>
                <Textarea id="note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
              <label className="flex items-center gap-2 text-sm text-stone-600 sm:col-span-2">
                <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="h-4 w-4" />
                Randevu hatırlatmalarını almak istiyorum.
              </label>
            </div>

            {submitError && (
              <p role="alert" className="mt-4 text-sm text-red-600">
                {submitError}
              </p>
            )}

            <div className="mt-8 flex justify-between">
              <Button
                variant="ghost"
                icon={false}
                onClick={() => setStep(3)}
              >
                Geri
              </Button>
              <Button onClick={submit} disabled={submitting || secondsLeft === 0}>
                {submitting ? "Gönderiliyor…" : "Randevuyu Onayla"}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
