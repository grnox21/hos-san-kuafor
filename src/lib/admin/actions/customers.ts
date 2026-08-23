import { createClient } from "@/lib/supabase/client";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";

// Client-callable (static export) — see services.ts for the RLS note.
// Both operations here are owner-only per RLS.

/** Deleting a customer never touches their past appointments (snapshot data survives). */
export async function deleteCustomer(id: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("customers").delete().eq("id", id);
  if (error) return fail("Müşteri silinemedi.");
  return ok(undefined, "Müşteri silindi.");
}

export async function deleteAllCustomers(): Promise<ActionResult<{ count: number }>> {
  const supabase = createClient();
  const { data, error } = await supabase.from("customers").delete().not("id", "is", null).select("id");
  if (error) return fail("Müşteriler silinemedi.");
  return ok({ count: data?.length ?? 0 }, `${data?.length ?? 0} müşteri silindi.`);
}
