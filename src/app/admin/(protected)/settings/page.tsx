"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRequireRole } from "@/lib/admin/use-admin";
import { SettingsForm } from "@/components/admin/settings-form";

const FIELDS = [
  { key: "business_name", label: "İşletme Adı" },
  { key: "brand_name", label: "Marka Adı" },
  { key: "phone", label: "Telefon" },
  { key: "whatsapp", label: "WhatsApp Numarası" },
  { key: "address_line_1", label: "Adres Satırı 1" },
  { key: "address_line_2", label: "Adres Satırı 2" },
  { key: "district", label: "Semt" },
  { key: "city", label: "Şehir" },
  { key: "postal_code", label: "Posta Kodu" },
  { key: "instagram_url", label: "Instagram Bağlantısı" },
  { key: "google_maps_url", label: "Google Maps Bağlantısı" },
  { key: "hours_note", label: "Çalışma Saatleri Notu" },
  { key: "seo_title", label: "SEO Başlığı" },
  { key: "seo_description", label: "SEO Açıklaması" },
] as const;

export default function SettingsPage() {
  useRequireRole(["owner", "admin"]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    createClient()
      .from("site_settings")
      .select("key, value")
      .then(({ data }) => {
        setValues(Object.fromEntries((data ?? []).map((row) => [row.key, row.value ?? ""])));
        setLoading(false);
      });
  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">Site Ayarları</h1>
      <p className="mt-1 text-sm text-neutral-500">Genel iletişim ve SEO bilgileri.</p>
      <div className="mt-8 max-w-2xl">
        {/* SettingsForm seeds its form state from initialValues on mount — must not render before the fetch resolves. */}
        {!loading && <SettingsForm fields={FIELDS} initialValues={values} />}
      </div>
    </div>
  );
}
