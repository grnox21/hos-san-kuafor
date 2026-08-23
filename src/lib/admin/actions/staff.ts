import { createClient } from "@/lib/supabase/client";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";

// Client-callable — see services.ts for the permission note.

export type StaffInput = {
  name: string;
  slug: string;
  specialty: string;
  bio: string;
  contactNumber: string;
  isActive: boolean;
  sortOrder: number;
};

export async function createStaff(input: StaffInput): Promise<ActionResult<{ id: string }>> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("staff_members")
    .insert({
      name: input.name,
      slug: input.slug,
      specialty: input.specialty || null,
      bio: input.bio || null,
      contact_number: input.contactNumber || null,
      is_active: input.isActive,
      sort_order: input.sortOrder,
    })
    .select("id")
    .single();
  if (error || !data) return fail("Ekip üyesi eklenemedi. Slug benzersiz olmalı.");
  return ok({ id: data.id }, "Ekip üyesi eklendi.");
}

export async function updateStaff(id: string, input: StaffInput): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase
    .from("staff_members")
    .update({
      name: input.name,
      slug: input.slug,
      specialty: input.specialty || null,
      bio: input.bio || null,
      contact_number: input.contactNumber || null,
      is_active: input.isActive,
      sort_order: input.sortOrder,
    })
    .eq("id", id);
  if (error) return fail("Ekip üyesi güncellenemedi.");
  return ok(undefined, "Ekip üyesi güncellendi.");
}

export async function updateStaffPhoto(id: string, photoUrl: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("staff_members").update({ photo_url: photoUrl }).eq("id", id);
  if (error) return fail("Profil fotoğrafı güncellenemedi.");
  return ok(undefined, "Profil fotoğrafı güncellendi.");
}

/** Uploads a profile headshot to Storage (RLS-gated) and links it to the staff row. */
export async function uploadStaffProfilePhoto(staffId: string, formData: FormData): Promise<ActionResult<{ url: string }>> {
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) return fail("Dosya bulunamadı.");
  const supabase = createClient();
  const path = `${staffId}/profile-${Date.now()}.${file.name.split(".").pop() ?? "jpg"}`;
  const { error: uploadError } = await supabase.storage.from("staff-photos").upload(path, file, { upsert: true });
  if (uploadError) return fail("Fotoğraf yüklenemedi.");
  const { data: publicUrl } = supabase.storage.from("staff-photos").getPublicUrl(path);
  const { error } = await supabase.from("staff_members").update({ photo_url: publicUrl.publicUrl }).eq("id", staffId);
  if (error) return fail("Fotoğraf kaydedilemedi.");
  return ok({ url: publicUrl.publicUrl }, "Profil fotoğrafı güncellendi.");
}

/** Uploads a gallery photo (staff's own portfolio) to Storage and records it. */
export async function uploadStaffGalleryPhoto(staffId: string, formData: FormData): Promise<ActionResult> {
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) return fail("Dosya bulunamadı.");
  const supabase = createClient();
  const path = `${staffId}/gallery-${Date.now()}.${file.name.split(".").pop() ?? "jpg"}`;
  const { error: uploadError } = await supabase.storage.from("staff-photos").upload(path, file);
  if (uploadError) return fail("Fotoğraf yüklenemedi.");
  const { error } = await supabase.from("staff_photos").insert({ staff_id: staffId, storage_path: path });
  if (error) return fail("Fotoğraf kaydedilemedi.");
  return ok(undefined, "Fotoğraf eklendi.");
}

/** Owner only (backend-enforced) — also purges the Storage files (profile photo + gallery) before deleting the row. */
export async function deleteStaff(id: string): Promise<ActionResult> {
  const supabase = createClient();

  const { data: photos } = await supabase.from("staff_photos").select("storage_path").eq("staff_id", id);
  const { data: staffRow } = await supabase.from("staff_members").select("photo_url").eq("id", id).maybeSingle();

  const paths = (photos ?? []).map((p) => p.storage_path);
  const photoUrl = staffRow?.photo_url;
  if (photoUrl) {
    // photo_url is a full "/uploads/staff-photos/<path>" URL — storage.remove() wants just <path>.
    const marker = "/uploads/staff-photos/";
    const idx = photoUrl.indexOf(marker);
    if (idx !== -1) paths.push(photoUrl.slice(idx + marker.length));
  }
  if (paths.length > 0) {
    await supabase.storage.from("staff-photos").remove(paths);
  }

  const { error } = await supabase.from("staff_members").delete().eq("id", id);
  if (error) return fail("Ekip üyesi silinemedi.");
  return ok(undefined, "Ekip üyesi silindi.");
}

/** Owner only (backend-enforced). */
export async function deleteStaffPhoto(photoId: string, storagePath: string): Promise<ActionResult> {
  const supabase = createClient();
  await supabase.storage.from("staff-photos").remove([storagePath]);
  const { error } = await supabase.from("staff_photos").delete().eq("id", photoId);
  if (error) return fail("Fotoğraf silinemedi.");
  return ok(undefined, "Fotoğraf silindi.");
}

/** Creates a login for a staff member (hostinger-backend/api/endpoints/staff_login_create.php). */
export async function createStaffLogin(staffId: string, email: string, password: string): Promise<ActionResult> {
  const res = await fetch("/api/endpoints/staff_login_create.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ staffId, email, password }),
  });
  const json = await res.json();
  if (json.error) {
    return fail(json.error.message === "Bu e-posta zaten kayıtlı." ? json.error.message : "Hesap oluşturulamadı.");
  }
  return ok(undefined, "Giriş hesabı oluşturuldu.");
}
