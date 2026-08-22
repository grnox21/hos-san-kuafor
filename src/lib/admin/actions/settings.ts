"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/admin/auth";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";

export async function saveSiteSettings(values: Record<string, string>): Promise<ActionResult> {
  await requireAdmin(["owner", "admin"]);
  const supabase = await createClient();
  const rows = Object.entries(values).map(([key, value]) => ({ key, value }));
  const { error } = await supabase.from("site_settings").upsert(rows, { onConflict: "key" });
  if (error) return fail("Ayarlar kaydedilemedi.");
  revalidatePath("/admin/settings");
  revalidatePath("/");
  return ok(undefined, "Site ayarları kaydedildi.");
}

export type WhatsAppSettingsInput = {
  provider: string;
  notificationsEnabled: boolean;
  sendCustomerConfirmation: boolean;
  sendCustomerReminder: boolean;
};

export async function saveWhatsAppSettings(input: WhatsAppSettingsInput): Promise<ActionResult> {
  await requireAdmin(["owner", "admin"]);
  const supabase = await createClient();
  const { error } = await supabase
    .from("notification_provider_settings")
    .update({
      provider: input.provider,
      notifications_enabled: input.notificationsEnabled,
      send_customer_confirmation: input.sendCustomerConfirmation,
      send_customer_reminder: input.sendCustomerReminder,
      updated_at: new Date().toISOString(),
    })
    .eq("id", true);
  if (error) return fail("WhatsApp ayarları kaydedilemedi.");
  revalidatePath("/admin/whatsapp");
  return ok(undefined, "WhatsApp ayarları kaydedildi.");
}

/**
 * Sends a one-off test message. Real provider credentials (API tokens,
 * account IDs) live only in server environment variables — never in this
 * form or the database — per spec §k.
 */
export async function sendTestWhatsAppMessage(recipientPhone: string): Promise<ActionResult> {
  await requireAdmin(["owner", "admin"]);
  const provider = process.env.WHATSAPP_PROVIDER ?? "click_to_chat";
  const token = process.env.WHATSAPP_API_TOKEN;

  if (provider === "click_to_chat" || !token) {
    return fail(
      "Şu an yalnızca click-to-chat bağlantısı aktif (gerçek API yapılandırılmadı). WHATSAPP_API_TOKEN ortam değişkenini ayarlayın.",
    );
  }

  // A real Meta Cloud API / Twilio call would send to `recipientPhone` here,
  // reading credentials exclusively from process.env — intentionally not
  // implemented against a specific provider without live credentials to
  // test against.
  void recipientPhone;
  return fail("Sağlayıcı entegrasyonu bu ortamda yapılandırılmadı.");
}
