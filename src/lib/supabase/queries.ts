import { createClient } from "@/lib/supabase/server";
import type { GalleryImage, Service, SiteSetting, StaffMember } from "@/lib/supabase/types";

/**
 * Every query here is defensive: if Supabase isn't configured yet (no env
 * vars — e.g. a fresh checkout before the owner connects a project) or a
 * request fails, we return an empty result instead of throwing, so the
 * marketing site still renders and shows its designed empty states.
 */
const isConfigured =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function getActiveStaff(): Promise<StaffMember[]> {
  if (!isConfigured) return [];
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("staff_members")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    return data ?? [];
  } catch {
    return [];
  }
}

export async function getActiveServices(): Promise<Service[]> {
  if (!isConfigured) return [];
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("services")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    return data ?? [];
  } catch {
    return [];
  }
}

export async function getGalleryImagesForPage(page: string): Promise<GalleryImage[]> {
  if (!isConfigured) return [];
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("gallery_images")
      .select("*")
      .contains("pages", [page])
      .order("sort_order", { ascending: true });
    return data ?? [];
  } catch {
    return [];
  }
}

export async function getSiteSettings(): Promise<Record<string, string>> {
  if (!isConfigured) return {};
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("site_settings").select("key, value");
    const rows = (data ?? []) as Pick<SiteSetting, "key" | "value">[];
    return Object.fromEntries(rows.map((row) => [row.key, row.value ?? ""]));
  } catch {
    return {};
  }
}
