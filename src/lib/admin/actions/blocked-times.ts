import { createClient } from "@/lib/supabase/client";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";

// Client-callable (static export) — see services.ts for the RLS note.

export async function createBlockedTime(input: {
  staffId: string | null;
  startAt: string;
  endAt: string;
  reason: string;
}): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("blocked_times").insert({
    staff_id: input.staffId,
    start_at: input.startAt,
    end_at: input.endAt,
    reason: input.reason || null,
  });
  if (error) return fail("Kapalı zaman eklenemedi.");
  return ok(undefined, "Kapalı zaman eklendi.");
}

export async function deleteBlockedTime(id: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("blocked_times").delete().eq("id", id);
  if (error) return fail("Kapalı zaman silinemedi.");
  return ok(undefined, "Kapalı zaman silindi.");
}
