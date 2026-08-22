"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/admin/auth";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";
import type { AppointmentStatus } from "@/lib/supabase/types";

export async function updateAppointmentStatus(
  id: string,
  status: AppointmentStatus,
): Promise<ActionResult> {
  await requireAdmin(); // owner, admin, or staff — RLS scopes staff to their own rows
  const supabase = await createClient();
  const { error } = await supabase.from("appointments").update({ status }).eq("id", id);
  if (error) return fail("Randevu güncellenemedi. Lütfen tekrar deneyin.");
  revalidatePath("/admin/appointments");
  revalidatePath("/admin");
  revalidatePath("/admin/calendar");
  return ok(undefined, "Randevu güncellendi.");
}

export async function rescheduleAppointment(
  id: string,
  startAt: string,
  totalDurationMinutes: number,
): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createClient();
  const endAt = new Date(new Date(startAt).getTime() + totalDurationMinutes * 60000).toISOString();
  const { error } = await supabase.from("appointments").update({ start_at: startAt, end_at: endAt }).eq("id", id);
  if (error) return fail("Randevu yeniden planlanamadı.");
  revalidatePath("/admin/appointments");
  revalidatePath("/admin/calendar");
  return ok(undefined, "Randevu yeniden planlandı.");
}

export async function createAdminAppointment(input: {
  staffId: string;
  serviceIds: string[];
  startAt: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  note: string | null;
  notifyCustomer: boolean;
}): Promise<ActionResult> {
  await requireAdmin(["owner", "admin", "staff"]);
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_public_appointment", {
    p_staff_id: input.staffId,
    p_service_ids: input.serviceIds,
    p_start_at: input.startAt,
    p_customer_name: input.customerName,
    p_customer_phone: input.customerPhone,
    p_customer_email: input.customerEmail,
    p_note: input.note,
    p_notify_customer: input.notifyCustomer,
  });
  if (error) return fail(error.message === "SLOT_UNAVAILABLE" ? "Bu saat dolu." : "Randevu oluşturulamadı.");
  revalidatePath("/admin/appointments");
  revalidatePath("/admin");
  revalidatePath("/admin/calendar");
  return ok(undefined, "Randevu oluşturuldu.");
}

/** Owner only — permanent delete, separate from cancel. */
export async function deleteAppointment(id: string): Promise<ActionResult> {
  const admin = await requireAdmin(["owner"]);
  void admin;
  const supabase = await createClient();
  const { error } = await supabase.from("appointments").delete().eq("id", id);
  if (error) return fail("Randevu silinemedi.");
  revalidatePath("/admin/appointments");
  return ok(undefined, "Randevu kalıcı olarak silindi.");
}

/** Owner only — bulk delete every appointment whose end_at is in the past. */
export async function deletePastAppointments(): Promise<ActionResult<{ count: number }>> {
  await requireAdmin(["owner"]);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("appointments")
    .delete()
    .lt("end_at", new Date().toISOString())
    .select("id");
  if (error) return fail("Geçmiş randevular silinemedi.");
  revalidatePath("/admin/appointments");
  return ok({ count: data?.length ?? 0 }, `${data?.length ?? 0} geçmiş randevu silindi.`);
}
