import { createClient } from "@/lib/supabase/client";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";

// Client-callable (static export — no Next.js server to run "use server"
// actions on). Every write here is still enforced by RLS ("admin/owner
// write services" / "owner delete services" in 0001_init.sql) regardless
// of who calls it or from where — the UI's role checks are for UX, not
// the actual security boundary.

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

/** Owner only (RLS-enforced). */
export async function deleteService(id: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("services").delete().eq("id", id);
  if (error) return fail("Hizmet silinemedi.");
  return ok(undefined, "Hizmet silindi.");
}
