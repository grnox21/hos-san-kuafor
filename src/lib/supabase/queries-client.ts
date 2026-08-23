"use client";

import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { GalleryImage, Service, SiteSetting, StaffMember } from "@/lib/supabase/types";

/**
 * Browser-side twins of `@/lib/supabase/queries` (which uses the
 * cookie-bound server client — unusable in a static export, where there is
 * no per-request server). These run in the visitor's browser against the
 * anon key, relying on the same "public read" RLS policies the server
 * versions relied on. Same defensive shape: unconfigured or failed reads
 * return an empty result instead of throwing, so pages render their
 * designed empty states.
 */
const isConfigured = isSupabaseConfigured();

export async function getActiveStaff(): Promise<StaffMember[]> {
  if (!isConfigured) return [];
  try {
    const supabase = createClient();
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
    const supabase = createClient();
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
    const supabase = createClient();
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
    const supabase = createClient();
    const { data } = await supabase.from("site_settings").select("key, value");
    const rows = (data ?? []) as Pick<SiteSetting, "key" | "value">[];
    return Object.fromEntries(rows.map((row) => [row.key, row.value ?? ""]));
  } catch {
    return {};
  }
}
