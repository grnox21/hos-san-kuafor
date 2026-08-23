import { createClient } from "@/lib/supabase/client";
import { ok, fail, type ActionResult } from "@/lib/admin/action-result";

// Client-callable (static export) — see services.ts for the RLS note.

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
 * §k). A static export has no server to hold them on, so sending a real
 * test message isn't available here at all; wire this back up to a small
 * server endpoint (e.g. a Supabase Edge Function reading the token from its
 * own environment) if a real WhatsApp Business API integration is added
 * later.
 */
export async function sendTestWhatsAppMessage(recipientPhone: string): Promise<ActionResult> {
  void recipientPhone;
  return fail(
    "Şu an yalnızca click-to-chat bağlantısı aktif. Gerçek API testi bu statik sürümde kullanılamaz — sunucu tarafı bir entegrasyon (ör. Supabase Edge Function) gerekir.",
  );
}
