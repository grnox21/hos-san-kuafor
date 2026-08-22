"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/admin/auth";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";

export async function createBlockedTime(input: {
  staffId: string | null;
  startAt: string;
  endAt: string;
  reason: string;
}): Promise<ActionResult> {
  await requireAdmin(["owner", "admin"]);
  const supabase = await createClient();
  const { error } = await supabase.from("blocked_times").insert({
    staff_id: input.staffId,
    start_at: input.startAt,
    end_at: input.endAt,
    reason: input.reason || null,
  });
  if (error) return fail("Kapalı zaman eklenemedi.");
  revalidatePath("/admin/blocked");
  return ok(undefined, "Kapalı zaman eklendi.");
}

export async function deleteBlockedTime(id: string): Promise<ActionResult> {
  await requireAdmin(["owner", "admin"]);
  const supabase = await createClient();
  const { error } = await supabase.from("blocked_times").delete().eq("id", id);
  if (error) return fail("Kapalı zaman silinemedi.");
  revalidatePath("/admin/blocked");
  return ok(undefined, "Kapalı zaman silindi.");
}
