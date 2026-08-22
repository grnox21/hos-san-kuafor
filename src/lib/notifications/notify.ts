import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

export type NotificationType = "confirmation" | "reminder";

/**
 * The single, clear call-out point for appointment notifications
 * (bookingsystemspec.md §6) — everything upstream (the booking hold/confirm
 * flow, the reminder cron route) calls this one function; only this
 * function knows about the provider. Real delivery is intentionally not
 * wired to a specific provider without live credentials — see
 * WHATSAPP_* in .env.example and src/lib/admin/actions/settings.ts, which
 * this reads the same settings/env vars from.
 */
export async function sendAppointmentNotification(
  supabase: SupabaseClient<Database>,
  appointmentId: string,
  type: NotificationType,
): Promise<{ sent: boolean; reason?: string }> {
  const { data: settings } = await supabase
    .from("notification_provider_settings")
    .select("*")
    .eq("id", true)
    .maybeSingle();

  if (!settings || !settings.notifications_enabled) {
    return { sent: false, reason: "notifications_disabled" };
  }
  if (type === "confirmation" && !settings.send_customer_confirmation) {
    return { sent: false, reason: "confirmation_disabled" };
  }
  if (type === "reminder" && !settings.send_customer_reminder) {
    return { sent: false, reason: "reminder_disabled" };
  }

  const { data: appointment } = await supabase
    .from("appointments")
    .select("customer_name, customer_phone, notify_customer, start_at")
    .eq("id", appointmentId)
    .maybeSingle();

  if (!appointment || !appointment.notify_customer || !appointment.customer_phone) {
    return { sent: false, reason: "customer_opted_out" };
  }

  const token = process.env.WHATSAPP_API_TOKEN;
  if (settings.provider === "click_to_chat" || !token) {
    // No real API configured — click-to-chat is a link the salon staff
    // click manually, not something this server can send on its own.
    // Nothing to do here; this is the expected state until a real
    // provider is configured.
    return { sent: false, reason: "no_real_provider_configured" };
  }

  // A real Meta Cloud API / Twilio call would go here, reading credentials
  // exclusively from process.env, addressed to appointment.customer_phone.
  // Intentionally not implemented against a specific provider without live
  // credentials to build and test against.
  return { sent: false, reason: "provider_not_implemented" };
}
