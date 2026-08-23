import { createClient } from "@/lib/supabase/client";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";

// Client-callable — talks to hostinger-backend/api/table.php over fetch
// (via the src/lib/supabase/client.ts shim). Every write here is still
// enforced server-side by that endpoint's per-table permission map
// ("admin_or_owner"/"owner" for services — see its $TABLES config)
// regardless of who calls it or from where — the UI's role checks are for
// UX, not the actual security boundary.

export type ServiceInput = {
  name: string;
  description: string;
  price: number;
  durationMinutes: number;
  isActive: boolean;
  sortOrder: number;
};

export async function createService(input: ServiceInput): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("services").insert({
    name: input.name,
    description: input.description || null,
    price: input.price,
    duration_minutes: input.durationMinutes,
    is_active: input.isActive,
    sort_order: input.sortOrder,
  });
  if (error) return fail("Hizmet eklenemedi.");
  return ok(undefined, "Hizmet eklendi.");
}

export async function updateService(id: string, input: ServiceInput): Promise<ActionResult> {
  const supabase = createClient();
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
  return ok(undefined, "Hizmet güncellendi.");
}

/** Owner only (backend-enforced). */
export async function deleteService(id: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("services").delete().eq("id", id);
  if (error) return fail("Hizmet silinemedi.");
  return ok(undefined, "Hizmet silindi.");
}
