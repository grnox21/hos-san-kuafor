import { createClient } from "@/lib/supabase/client";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";

// Client-callable (static export) — see services.ts for the RLS note.

export const GALLERY_PAGES = [
  { value: "gallery", label: "Galeri" },
  { value: "about", label: "Hakkımızda" },
] as const;

export async function uploadGalleryImage(formData: FormData, pages: string[], altText: string): Promise<ActionResult> {
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) return fail("Dosya bulunamadı.");
  const supabase = createClient();
  const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]/g, "-")}`;
  const { error: uploadError } = await supabase.storage.from("gallery").upload(path, file);
  if (uploadError) return fail("Görsel yüklenemedi.");
  const { error } = await supabase.from("gallery_images").insert({ storage_path: path, pages, alt_text: altText || null });
  if (error) return fail("Görsel kaydedilemedi.");
  return ok(undefined, "Görsel eklendi.");
}

export async function updateGalleryImagePages(id: string, pages: string[]): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("gallery_images").update({ pages }).eq("id", id);
  if (error) return fail("Güncellenemedi.");
  return ok(undefined, "Görünürlük güncellendi.");
}

/**
 * Owner only (RLS-enforced). The original server version also purged the
 * file from Storage via the service-role client — a static export has no
 * server to hold that key on, so this version only deletes the DB row
 * (RLS-safe with the anon key). The file itself is left behind in the
 * `gallery` bucket; it just won't be linked/shown anywhere. Clear it out
 * occasionally from the Supabase Dashboard → Storage if that matters.
 */
export async function deleteGalleryImage(id: string, storagePath: string): Promise<ActionResult> {
  void storagePath;
  const supabase = createClient();
  const { error } = await supabase.from("gallery_images").delete().eq("id", id);
  if (error) return fail("Görsel silinemedi.");
  return ok(undefined, "Görsel silindi.");
}
