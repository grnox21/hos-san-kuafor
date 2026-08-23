import { createClient } from "@/lib/supabase/client";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";

// Client-callable — talks to hostinger-backend/api/endpoints/rpc_*.php
// over fetch (via the src/lib/supabase/client.ts shim). Both RPC endpoints
// re-validate everything server-side (slot conflicts, hold expiry) — the
// browser is never trusted with anything security-relevant here.

export type HoldResult = {
  appointmentId: string;
  holdExpiresAt: string;
  totalPrice: number;
  totalDurationMinutes: number;
};

/** Reserves a slot the instant the visitor picks it — before their contact info is known. */
export async function createHold(
  staffId: string,
  serviceIds: string[],
  startAt: string,
): Promise<ActionResult<HoldResult>> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("create_appointment_hold", {
    p_staff_id: staffId,
    p_service_ids: serviceIds,
    p_start_at: startAt,
  });

  if (error || !data || data.length === 0) {
    return fail(
      error?.message === "SLOT_UNAVAILABLE" ? "Bu saat az önce doldu. Lütfen başka bir saat seçin." : "Randevu ayırılamadı.",
    );
  }

  const row = data[0];
  return ok({
    appointmentId: row.appointment_id,
    holdExpiresAt: row.hold_expires_at,
    totalPrice: Number(row.total_price),
    totalDurationMinutes: row.total_duration_minutes,
  });
}

/** Releases a hold early — the visitor picked a different slot or left the flow. */
export async function releaseHold(appointmentId: string): Promise<void> {
  const supabase = createClient();
  await supabase.rpc("release_appointment_hold", { p_appointment_id: appointmentId });
}

/**
 * Fills in contact info, re-validates availability, and finalizes the
 * booking. No WhatsApp notification fires afterwards — real provider
 * delivery was never implemented against live credentials (see
 * src/lib/admin/actions/settings.ts's sendTestWhatsAppMessage); the
 * booking itself completes normally regardless.
 */
export async function confirmHold(input: {
  appointmentId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  note: string | null;
  notifyCustomer: boolean;
}): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.rpc("confirm_appointment_hold", {
    p_appointment_id: input.appointmentId,
    p_customer_name: input.customerName,
    p_customer_phone: input.customerPhone,
    p_customer_email: input.customerEmail,
    p_note: input.note,
    p_notify_customer: input.notifyCustomer,
  });

  if (error) {
    if (error.message === "HOLD_EXPIRED") {
      return fail("Bu randevu için ayrılan süre doldu. Lütfen tekrar bir saat seçin.");
    }
    if (error.message === "SLOT_UNAVAILABLE") {
      return fail("Bu saat az önce doldu. Lütfen başka bir saat seçin.");
    }
    return fail("Randevu onaylanamadı. Lütfen tekrar deneyin veya bizi arayın.");
  }

  return ok(undefined, "Randevunuz onaylandı.");
}
