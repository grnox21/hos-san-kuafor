import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin-client";
import { sendAppointmentNotification } from "@/lib/notifications/notify";

export const dynamic = "force-dynamic";

/**
 * Two jobs in one, meant to be hit on a schedule (bookingsystemspec.md §6):
 *   1. Release expired, never-confirmed holds so their slots free up.
 *   2. Send each upcoming appointment its one reminder, exactly once —
 *      reminder_sent_at is the guard against double-sending on the next run.
 *
 * Not tied to any specific scheduler: point Hostinger's Cron Jobs feature,
 * a Supabase Scheduled Function, or any external cron at this URL with
 * `?secret=<CRON_SECRET>` (or an `Authorization: Bearer <CRON_SECRET>`
 * header). Suggested cadence: every 5–10 minutes.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET not configured" }, { status: 500 });
  }

  const url = new URL(request.url);
  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? url.searchParams.get("secret");
  if (provided !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();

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

  return NextResponse.json({ ok: true, releasedHolds: releasedCount ?? 0, remindersSent: reminded });
}
