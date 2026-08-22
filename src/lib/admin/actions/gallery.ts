"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin-client";
import { requireAdmin } from "@/lib/admin/auth";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";

export const GALLERY_PAGES = [
  { value: "gallery", label: "Galeri" },
  { value: "about", label: "Hakkımızda" },
] as const;

export async function uploadGalleryImage(formData: FormData, pages: string[], altText: string): Promise<ActionResult> {
  await requireAdmin(["owner", "admin"]);
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) return fail("Dosya bulunamadı.");
  const supabase = await createClient();
  const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]/g, "-")}`;
  const { error: uploadError } = await supabase.storage.from("gallery").upload(path, file);
  if (uploadError) return fail("Görsel yüklenemedi.");
  const { error } = await supabase.from("gallery_images").insert({ storage_path: path, pages, alt_text: altText || null });
  if (error) return fail("Görsel kaydedilemedi.");
  revalidatePath("/admin/gallery");
  revalidatePath("/galeri");
  return ok(undefined, "Görsel eklendi.");
}

export async function updateGalleryImagePages(id: string, pages: string[]): Promise<ActionResult> {
  await requireAdmin(["owner", "admin"]);
  const supabase = await createClient();
  const { error } = await supabase.from("gallery_images").update({ pages }).eq("id", id);
  if (error) return fail("Güncellenemedi.");
  revalidatePath("/admin/gallery");
  revalidatePath("/galeri");
  return ok(undefined, "Görünürlük güncellendi.");
}

/** Owner only. */
export async function deleteGalleryImage(id: string, storagePath: string): Promise<ActionResult> {
  await requireAdmin(["owner"]);
  const supabase = await createClient();
  const admin = createAdminClient();
  await admin.storage.from("gallery").remove([storagePath]);
  const { error } = await supabase.from("gallery_images").delete().eq("id", id);
  if (error) return fail("Görsel silinemedi.");
  revalidatePath("/admin/gallery");
  revalidatePath("/galeri");
  return ok(undefined, "Görsel silindi.");
}
