// Supabase Edge Function — the static-export equivalent of the old
// `GET /api/cron/reminders` Next.js route (removed when this project moved
// to `output: 'export'`, which can't run a server-side route handler at
// all). Same two jobs, same guard against double-sending, ported straight
// across; only the runtime changed (Deno here instead of Node).
//
// Deploy: `supabase functions deploy cron-reminders` (needs the Supabase
// CLI logged in and linked to this project). Set the same CRON_SECRET
// value as a function secret: `supabase secrets set CRON_SECRET=...`.
// Then point a scheduler (Supabase's own Cron/pg_cron, or any external
// one) at:
//   https://<project-ref>.functions.supabase.co/cron-reminders?secret=<CRON_SECRET>
// every 5–10 minutes, same cadence as before.
//
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are already available to every
// Edge Function automatically — no need to set them yourself.

// @ts-expect-error -- Deno remote import, resolved by the Supabase Edge Functions runtime, not by this project's Node/TS toolchain.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type NotificationType = "confirmation" | "reminder";

async function sendAppointmentNotification(
  supabase: ReturnType<typeof createClient>,
  appointmentId: string,
  type: NotificationType,
): Promise<{ sent: boolean; reason?: string }> {
  const { data: settings } = await supabase
    .from("notification_provider_settings")
    .select("*")
    .eq("id", true)
    .maybeSingle();

  if (!settings || !settings.notifications_enabled) return { sent: false, reason: "notifications_disabled" };
  if (type === "confirmation" && !settings.send_customer_confirmation) {
    return { sent: false, reason: "confirmation_disabled" };
  }
  if (type === "reminder" && !settings.send_customer_reminder) return { sent: false, reason: "reminder_disabled" };

  const { data: appointment } = await supabase
    .from("appointments")
    .select("customer_name, customer_phone, notify_customer, start_at")
    .eq("id", appointmentId)
    .maybeSingle();

  if (!appointment || !appointment.notify_customer || !appointment.customer_phone) {
    return { sent: false, reason: "customer_opted_out" };
  }

  // @ts-expect-error -- Deno global, available at runtime in the Edge Functions sandbox.
  const token = Deno.env.get("WHATSAPP_API_TOKEN");
  if (settings.provider === "click_to_chat" || !token) {
    return { sent: false, reason: "no_real_provider_configured" };
  }

  // A real Meta Cloud API / Twilio call would go here — same intentionally
  // unimplemented state as the original src/lib/notifications/notify.ts.
  return { sent: false, reason: "provider_not_implemented" };
}

Deno.serve(async (req: Request) => {
  // @ts-expect-error -- Deno global.
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret) {
    return new Response(JSON.stringify({ error: "CRON_SECRET not configured" }), { status: 500 });
  }

  const url = new URL(req.url);
  const provided = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? url.searchParams.get("secret");
  if (provided !== secret) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }

  const supabase = createClient(
    // @ts-expect-error -- Deno global.
    Deno.env.get("SUPABASE_URL"),
    // @ts-expect-error -- Deno global.
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),
  );

  const { data: releasedCount } = await supabase.rpc("release_expired_holds");

  const windowEnd = new Date(Date.now() + 35 * 60 * 1000).toISOString();
  const { data: due } = await supabase
    .from("appointments")
    .select("id")
    .is("hold_expires_at", null)
    .is("reminder_sent_at", null)
    .in("status", ["pending", "confirmed"])
    .gte("start_at", new Date().toISOString())
    .lte("start_at", windowEnd);

  let reminded = 0;
  for (const row of due ?? []) {
    await sendAppointmentNotification(supabase, row.id, "reminder");
    await supabase.from("appointments").update({ reminder_sent_at: new Date().toISOString() }).eq("id", row.id);
    reminded++;
  }

  return new Response(JSON.stringify({ ok: true, releasedHolds: releasedCount ?? 0, remindersSent: reminded }), {
    headers: { "Content-Type": "application/json" },
  });
});
