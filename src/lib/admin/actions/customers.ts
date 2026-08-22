"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/admin/auth";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";

/** Owner only — deleting a customer never touches their past appointments (snapshot data survives). */
export async function deleteCustomer(id: string): Promise<ActionResult> {
  await requireAdmin(["owner"]);
  const supabase = await createClient();
  const { error } = await supabase.from("customers").delete().eq("id", id);
  if (error) return fail("Müşteri silinemedi.");
  revalidatePath("/admin/customers");
  return ok(undefined, "Müşteri silindi.");
}

export async function deleteAllCustomers(): Promise<ActionResult<{ count: number }>> {
  await requireAdmin(["owner"]);
  const supabase = await createClient();
  const { data, error } = await supabase.from("customers").delete().not("id", "is", null).select("id");
  if (error) return fail("Müşteriler silinemedi.");
  revalidatePath("/admin/customers");
  return ok({ count: data?.length ?? 0 }, `${data?.length ?? 0} müşteri silindi.`);
}
