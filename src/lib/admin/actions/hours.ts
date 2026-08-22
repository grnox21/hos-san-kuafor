"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/admin/auth";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";

export type WorkingHourInput = {
  weekday: number;
  isClosed: boolean;
  startTime: string | null;
  endTime: string | null;
};

export async function saveWorkingHours(staffId: string, hours: WorkingHourInput[]): Promise<ActionResult> {
  await requireAdmin(["owner", "admin"]);
  const supabase = await createClient();
  const { error } = await supabase.from("working_hours").upsert(
    hours.map((h) => ({
      staff_id: staffId,
      weekday: h.weekday,
      is_closed: h.isClosed,
      start_time: h.isClosed ? null : h.startTime,
      end_time: h.isClosed ? null : h.endTime,
    })),
    { onConflict: "staff_id,weekday" },
  );
  if (error) return fail("Çalışma saatleri kaydedilemedi.");
  revalidatePath("/admin/hours");
  return ok(undefined, "Çalışma saatleri güncellendi.");
}

export async function addBreakTime(staffId: string, weekday: number, startTime: string, endTime: string): Promise<ActionResult> {
  await requireAdmin(["owner", "admin"]);
  const supabase = await createClient();
  const { error } = await supabase.from("break_times").insert({ staff_id: staffId, weekday, start_time: startTime, end_time: endTime });
  if (error) return fail("Mola eklenemedi. Bitiş, başlangıçtan sonra olmalı.");
  revalidatePath("/admin/hours");
  return ok(undefined, "Mola eklendi.");
}

export async function deleteBreakTime(id: string): Promise<ActionResult> {
  await requireAdmin(["owner", "admin"]);
  const supabase = await createClient();
  const { error } = await supabase.from("break_times").delete().eq("id", id);
  if (error) return fail("Mola silinemedi.");
  revalidatePath("/admin/hours");
  return ok(undefined, "Mola silindi.");
}
