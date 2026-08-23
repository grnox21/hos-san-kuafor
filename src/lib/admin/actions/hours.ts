import { createClient } from "@/lib/supabase/client";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";

// Client-callable (static export) — see services.ts for the RLS note.

export type WorkingHourInput = {
  weekday: number;
  isClosed: boolean;
  startTime: string | null;
  endTime: string | null;
};

export async function saveWorkingHours(staffId: string, hours: WorkingHourInput[]): Promise<ActionResult> {
  const supabase = createClient();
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
  return ok(undefined, "Çalışma saatleri güncellendi.");
}

export async function addBreakTime(staffId: string, weekday: number, startTime: string, endTime: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("break_times").insert({ staff_id: staffId, weekday, start_time: startTime, end_time: endTime });
  if (error) return fail("Mola eklenemedi. Bitiş, başlangıçtan sonra olmalı.");
  return ok(undefined, "Mola eklendi.");
}

export async function deleteBreakTime(id: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("break_times").delete().eq("id", id);
  if (error) return fail("Mola silinemedi.");
  return ok(undefined, "Mola silindi.");
}
