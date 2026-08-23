import { createClient } from "@/lib/supabase/client";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";

// Client-callable (static export) — see services.ts for the RLS note.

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

/**
 * Owner only (RLS-enforced). The original server version also purged
 * Storage files via the service-role client — see gallery.ts's
 * deleteGalleryImage for why that's dropped here; same tradeoff (orphaned
 * files stay in the `staff-photos` bucket, unlinked and harmless).
 */
export async function deleteStaff(id: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("staff_members").delete().eq("id", id);
  if (error) return fail("Ekip üyesi silinemedi.");
  return ok(undefined, "Ekip üyesi silindi.");
}

/** Owner only (RLS-enforced). See deleteStaff above re: Storage cleanup. */
export async function deleteStaffPhoto(photoId: string, storagePath: string): Promise<ActionResult> {
  void storagePath;
  const supabase = createClient();
  const { error } = await supabase.from("staff_photos").delete().eq("id", photoId);
  if (error) return fail("Fotoğraf silinemedi.");
  return ok(undefined, "Fotoğraf silindi.");
}

/**
 * Creating a staff login needs `auth.admin.createUser` — a service-role-only
 * API that can never run in a browser (the key would be exposed to every
 * visitor). A static export has no server to hold that key on, so this
 * can't be done from the dashboard UI here.
 *
 * To give a staff member their own login: Supabase Dashboard →
 * Authentication → Users → Add user (set email + password, confirm the
 * email), then Table Editor → admin_users → insert a row with that user's
 * new `auth_user_id`, `role = 'staff'`, and `staff_id` = this person's row
 * in `staff_members`.
 */
export async function createStaffLogin(staffId: string, email: string, password: string): Promise<ActionResult> {
  void staffId;
  void email;
  void password;
  return fail(
    "Bu statik sürümde giriş hesabı buradan oluşturulamaz. Supabase Dashboard → Authentication → Users → Add user, " +
      "sonra Table Editor → admin_users tablosuna elle bir satır ekleyin (role: staff, staff_id: bu ekip üyesi).",
  );
}
