"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/admin/auth";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";

export type ServiceInput = {
  name: string;
  description: string;
  price: number;
  durationMinutes: number;
  isActive: boolean;
  sortOrder: number;
};

export async function createService(input: ServiceInput): Promise<ActionResult> {
  await requireAdmin(["owner", "admin"]);
  const supabase = await createClient();
  const { error } = await supabase.from("services").insert({
    name: input.name,
    description: input.description || null,
    price: input.price,
    duration_minutes: input.durationMinutes,
    is_active: input.isActive,
    sort_order: input.sortOrder,
  });
  if (error) return fail("Hizmet eklenemedi.");
  revalidatePath("/admin/services");
  return ok(undefined, "Hizmet eklendi.");
}

export async function updateService(id: string, input: ServiceInput): Promise<ActionResult> {
  await requireAdmin(["owner", "admin"]);
  const supabase = await createClient();
  const { error } = await supabase
    .from("services")
    .update({
      name: input.name,
      description: input.description || null,
      price: input.price,
      duration_minutes: input.durationMinutes,
      is_active: input.isActive,
      sort_order: input.sortOrder,
    })
    .eq("id", id);
  if (error) return fail("Hizmet güncellenemedi.");
  revalidatePath("/admin/services");
  return ok(undefined, "Hizmet güncellendi.");
}

/** Owner only — permanent delete. */
export async function deleteService(id: string): Promise<ActionResult> {
  await requireAdmin(["owner"]);
  const supabase = await createClient();
  const { error } = await supabase.from("services").delete().eq("id", id);
  if (error) return fail("Hizmet silinemedi.");
  revalidatePath("/admin/services");
  return ok(undefined, "Hizmet silindi.");
}
