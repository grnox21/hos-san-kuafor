import { createClient } from "@/lib/supabase/client";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";

// Client-callable — see services.ts for the permission note.

export async function saveSiteSettings(values: Record<string, string>): Promise<ActionResult> {
  const supabase = createClient();
  const rows = Object.entries(values).map(([key, value]) => ({ key, value }));
  const { error } = await supabase.from("site_settings").upsert(rows, { onConflict: "key" });
  if (error) return fail("Ayarlar kaydedilemedi.");
  return ok(undefined, "Site ayarları kaydedildi.");
}

export type WhatsAppSettingsInput = {
  provider: string;
  notificationsEnabled: boolean;
  sendCustomerConfirmation: boolean;
  sendCustomerReminder: boolean;
};

export async function saveWhatsAppSettings(input: WhatsAppSettingsInput): Promise<ActionResult> {
  const supabase = createClient();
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
  return ok(undefined, "WhatsApp ayarları kaydedildi.");
}

/**
 * Real provider credentials (API tokens, account IDs) must stay
 * server-only — never in a client bundle, this form, or the database (spec
 * §k). There is a real, always-on PHP server now (hostinger-backend/api/)
 * that COULD hold such a secret in its own config.php and send a real test
 * message — this just isn't wired up to a specific WhatsApp Business API
 * provider without live credentials to build and test against. Add a
 * hostinger-backend/api/endpoints/whatsapp_send_test.php reading the token
 * from config.php, and call it here, when a real provider is configured.
 */
export async function sendTestWhatsAppMessage(recipientPhone: string): Promise<ActionResult> {
  void recipientPhone;
  return fail(
    "Şu an yalnızca click-to-chat bağlantısı aktif (gerçek API yapılandırılmadı).",
  );
}
