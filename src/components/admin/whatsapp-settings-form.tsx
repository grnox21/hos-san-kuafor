"use client";

import { useState } from "react";
import { saveWhatsAppSettings, sendTestWhatsAppMessage, type WhatsAppSettingsInput } from "@/lib/admin/actions/settings";
import type { ActionResult } from "@/lib/admin/action-result";
import { Notice } from "@/components/admin/notice";

const PROVIDERS = [
  { value: "click_to_chat", label: "Click-to-Chat (bağlantı, API yok)" },
  { value: "meta_cloud_api", label: "Meta Cloud API" },
  { value: "twilio", label: "Twilio" },
];

export function WhatsAppSettingsForm({ initial }: { initial: WhatsAppSettingsInput }) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<ActionResult<unknown> | null>(null);
  const [testPhone, setTestPhone] = useState("");
  const [testing, setTesting] = useState(false);

  return (
    <div>
      <Notice result={notice} onDismiss={() => setNotice(null)} />

      <div className="space-y-4 rounded-md border border-neutral-200 bg-white p-6">
        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-600">Sağlayıcı</label>
          <select
            value={form.provider}
            onChange={(e) => setForm({ ...form, provider: e.target.value })}
            className="h-10 w-full rounded-md border border-neutral-300 px-3 text-sm"
          >
            {PROVIDERS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 text-sm text-neutral-700">
          <input
            type="checkbox"
            checked={form.notificationsEnabled}
            onChange={(e) => setForm({ ...form, notificationsEnabled: e.target.checked })}
          />
          Otomatik bildirimleri etkinleştir
        </label>
        <label className="flex items-center gap-2 text-sm text-neutral-700">
          <input
            type="checkbox"
            checked={form.sendCustomerConfirmation}
            onChange={(e) => setForm({ ...form, sendCustomerConfirmation: e.target.checked })}
          />
          Müşteriye randevu onayı gönder
        </label>
        <label className="flex items-center gap-2 text-sm text-neutral-700">
          <input
            type="checkbox"
            checked={form.sendCustomerReminder}
            onChange={(e) => setForm({ ...form, sendCustomerReminder: e.target.checked })}
          />
          Müşteriye randevu hatırlatması gönder
        </label>
        <p className="text-xs text-neutral-400">Personel bildirimleri her zaman gönderilir.</p>
      </div>

      <button
        onClick={async () => {
          setSaving(true);
          setNotice(await saveWhatsAppSettings(form));
          setSaving(false);
        }}
        disabled={saving}
        className="mt-5 h-10 rounded-md bg-neutral-900 px-5 text-sm text-white disabled:opacity-50"
      >
        {saving ? "Kaydediliyor…" : "Kaydet"}
      </button>

      <div className="mt-8 rounded-md border border-neutral-200 bg-white p-6">
        <label className="mb-1 block text-xs font-medium text-neutral-600">Test Mesajı</label>
        <div className="flex gap-2">
          <input
            value={testPhone}
            onChange={(e) => setTestPhone(e.target.value)}
            placeholder="05XX XXX XX XX"
            className="h-10 flex-1 rounded-md border border-neutral-300 px-3 text-sm"
          />
          <button
            onClick={async () => {
              setTesting(true);
              setNotice(await sendTestWhatsAppMessage(testPhone));
              setTesting(false);
            }}
            disabled={testing || !testPhone}
            className="h-10 rounded-md border border-neutral-300 px-4 text-sm text-neutral-700 disabled:opacity-50"
          >
            {testing ? "Gönderiliyor…" : "Test Gönder"}
          </button>
        </div>
      </div>
    </div>
  );
}
