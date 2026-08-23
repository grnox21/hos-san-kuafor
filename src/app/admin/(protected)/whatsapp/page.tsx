"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRequireRole } from "@/lib/admin/use-admin";
import { WhatsAppSettingsForm } from "@/components/admin/whatsapp-settings-form";

export default function WhatsAppPage() {
  useRequireRole(["owner", "admin"]);
  const [initial, setInitial] = useState<{
    provider: string;
    notificationsEnabled: boolean;
    sendCustomerConfirmation: boolean;
    sendCustomerReminder: boolean;
  } | null>(null);

  useEffect(() => {
    createClient()
      .from("notification_provider_settings")
      .select("*")
      .eq("id", true)
      .maybeSingle()
      .then(({ data }) => {
        setInitial({
          provider: data?.provider ?? "click_to_chat",
          notificationsEnabled: data?.notifications_enabled ?? true,
          sendCustomerConfirmation: data?.send_customer_confirmation ?? true,
          sendCustomerReminder: data?.send_customer_reminder ?? true,
        });
      });
  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">WhatsApp Bildirimleri</h1>
      <p className="mt-1 text-sm text-neutral-500 max-w-lg">
        Bağlantı bilgileri (API anahtarı, hesap kimliği) yalnızca sunucu ortam değişkenlerinde tutulur; bu formdan
        görüntülenmez veya düzenlenmez.
      </p>
      <div className="mt-8 max-w-md">
        {/* WhatsAppSettingsForm seeds its form state from `initial` on mount — must not render before the fetch resolves. */}
        {initial && <WhatsAppSettingsForm initial={initial} />}
      </div>
    </div>
  );
}
