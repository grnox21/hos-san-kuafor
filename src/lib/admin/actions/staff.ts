"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin-client";
import { requireAdmin } from "@/lib/admin/auth";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";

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
  await requireAdmin(["owner", "admin"]);
  const supabase = await createClient();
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
  revalidatePath("/admin/staff");
  return ok({ id: data.id }, "Ekip üyesi eklendi.");
}

export async function updateStaff(id: string, input: StaffInput): Promise<ActionResult> {
  await requireAdmin(["owner", "admin"]);
  const supabase = await createClient();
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
  revalidatePath("/admin/staff");
  return ok(undefined, "Ekip üyesi güncellendi.");
}

export async function updateStaffPhoto(id: string, photoUrl: string): Promise<ActionResult> {
  await requireAdmin(["owner", "admin"]);
  const supabase = await createClient();
  const { error } = await supabase.from("staff_members").update({ photo_url: photoUrl }).eq("id", id);
  if (error) return fail("Profil fotoğrafı güncellenemedi.");
  revalidatePath("/admin/staff");
  return ok(undefined, "Profil fotoğrafı güncellendi.");
}

/** Uploads a profile headshot to Storage (RLS-gated) and links it to the staff row. */
export async function uploadStaffProfilePhoto(staffId: string, formData: FormData): Promise<ActionResult<{ url: string }>> {
  await requireAdmin(["owner", "admin"]);
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) return fail("Dosya bulunamadı.");
  const supabase = await createClient();
  const path = `${staffId}/profile-${Date.now()}.${file.name.split(".").pop() ?? "jpg"}`;
  const { error: uploadError } = await supabase.storage.from("staff-photos").upload(path, file, { upsert: true });
  if (uploadError) return fail("Fotoğraf yüklenemedi.");
  const { data: publicUrl } = supabase.storage.from("staff-photos").getPublicUrl(path);
  const { error } = await supabase.from("staff_members").update({ photo_url: publicUrl.publicUrl }).eq("id", staffId);
  if (error) return fail("Fotoğraf kaydedilemedi.");
  revalidatePath("/admin/staff");
  return ok({ url: publicUrl.publicUrl }, "Profil fotoğrafı güncellendi.");
}

/** Uploads a gallery photo (staff's own portfolio) to Storage and records it. */
export async function uploadStaffGalleryPhoto(staffId: string, formData: FormData): Promise<ActionResult> {
  await requireAdmin(["owner", "admin"]);
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) return fail("Dosya bulunamadı.");
  const supabase = await createClient();
  const path = `${staffId}/gallery-${Date.now()}.${file.name.split(".").pop() ?? "jpg"}`;
  const { error: uploadError } = await supabase.storage.from("staff-photos").upload(path, file);
  if (uploadError) return fail("Fotoğraf yüklenemedi.");
  const { error } = await supabase.from("staff_photos").insert({ staff_id: staffId, storage_path: path });
  if (error) return fail("Fotoğraf kaydedilemedi.");
  revalidatePath("/admin/staff");
  return ok(undefined, "Fotoğraf eklendi.");
}

/** Owner only — also cleans up Storage (profile photo + gallery) before deleting the row. */
export async function deleteStaff(id: string): Promise<ActionResult> {
  await requireAdmin(["owner"]);
  const supabase = await createClient();
  const admin = createAdminClient();

  const { data: photos } = await supabase.from("staff_photos").select("storage_path").eq("staff_id", id);
  const { data: staffRow } = await supabase.from("staff_members").select("photo_url").eq("id", id).maybeSingle();

  const paths = (photos ?? []).map((p) => p.storage_path);
  if (staffRow?.photo_url) paths.push(staffRow.photo_url);
  if (paths.length > 0) {
    await admin.storage.from("staff-photos").remove(paths);
  }

  const { error } = await supabase.from("staff_members").delete().eq("id", id);
  if (error) return fail("Ekip üyesi silinemedi.");
  revalidatePath("/admin/staff");
  return ok(undefined, "Ekip üyesi silindi.");
}

/** Owner only. */
export async function deleteStaffPhoto(photoId: string, storagePath: string): Promise<ActionResult> {
  await requireAdmin(["owner"]);
  const supabase = await createClient();
  const admin = createAdminClient();
  await admin.storage.from("staff-photos").remove([storagePath]);
  const { error } = await supabase.from("staff_photos").delete().eq("id", photoId);
  if (error) return fail("Fotoğraf silinemedi.");
  revalidatePath("/admin/staff");
  return ok(undefined, "Fotoğraf silindi.");
}

/** Creates a Supabase Auth login for a staff member and links it via admin_users. */
export async function createStaffLogin(staffId: string, email: string, password: string): Promise<ActionResult> {
  await requireAdmin(["owner", "admin"]);
  const admin = createAdminClient();

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (createError || !created.user) {
    return fail(createError?.message === "User already registered" ? "Bu e-posta zaten kayıtlı." : "Hesap oluşturulamadı.");
  }

  const { error: linkError } = await admin
    .from("admin_users")
    .insert({ auth_user_id: created.user.id, role: "staff", staff_id: staffId });
  if (linkError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return fail("Hesap oluşturuldu ama personelle eşlenemedi. Tekrar deneyin.");
  }

  revalidatePath("/admin/staff");
  return ok(undefined, "Giriş hesabı oluşturuldu.");
}
