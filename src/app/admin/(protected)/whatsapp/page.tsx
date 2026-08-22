import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { WhatsAppSettingsForm } from "@/components/admin/whatsapp-settings-form";

export const metadata: Metadata = { title: "WhatsApp Ayarları" };

export default async function WhatsAppPage() {
  await requireAdmin(["owner", "admin"]);
  const supabase = await createClient();
  const { data } = await supabase.from("notification_provider_settings").select("*").eq("id", true).maybeSingle();

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">WhatsApp Bildirimleri</h1>
      <p className="mt-1 text-sm text-neutral-500 max-w-lg">
        Bağlantı bilgileri (API anahtarı, hesap kimliği) yalnızca sunucu ortam değişkenlerinde tutulur; bu
        formdan görüntülenmez veya düzenlenmez.
      </p>
      <div className="mt-8 max-w-md">
        <WhatsAppSettingsForm
          initial={{
            provider: data?.provider ?? "click_to_chat",
            notificationsEnabled: data?.notifications_enabled ?? true,
            sendCustomerConfirmation: data?.send_customer_confirmation ?? true,
            sendCustomerReminder: data?.send_customer_reminder ?? true,
          }}
        />
      </div>
    </div>
  );
}
