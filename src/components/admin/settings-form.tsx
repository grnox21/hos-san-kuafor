"use client";

import { useState } from "react";
import { saveSiteSettings } from "@/lib/admin/actions/settings";
import type { ActionResult } from "@/lib/admin/action-result";
import { Notice } from "@/components/admin/notice";

export function SettingsForm({
  fields,
  initialValues,
}: {
  fields: readonly { key: string; label: string }[];
  initialValues: Record<string, string>;
}) {
  const [values, setValues] = useState(initialValues);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<ActionResult<unknown> | null>(null);

  async function submit() {
    setSaving(true);
    const result = await saveSiteSettings(values);
    setSaving(false);
    setNotice(result);
  }

  return (
    <div>
      <Notice result={notice} onDismiss={() => setNotice(null)} />
      <div className="space-y-4 rounded-md border border-neutral-200 bg-white p-6">
        {fields.map((field) => (
          <div key={field.key}>
            <label className="mb-1 block text-xs font-medium text-neutral-600">{field.label}</label>
            <input
              value={values[field.key] ?? ""}
              onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
              className="h-10 w-full rounded-md border border-neutral-300 px-3 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </div>
        ))}
      </div>
      <button
        onClick={submit}
        disabled={saving}
        className="mt-5 h-10 rounded-md bg-neutral-900 px-5 text-sm text-white disabled:opacity-50"
      >
        {saving ? "Kaydediliyor…" : "Kaydet"}
      </button>
    </div>
  );
}
