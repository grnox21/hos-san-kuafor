"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import type { Service } from "@/lib/supabase/types";
import { createService, deleteService, updateService, type ServiceInput } from "@/lib/admin/actions/services";
import type { ActionResult } from "@/lib/admin/action-result";
import { Notice } from "@/components/admin/notice";
import { cn } from "@/lib/utils";

const priceFormatter = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 });

function emptyForm(sortOrder: number): ServiceInput {
  return { name: "", description: "", price: 0, durationMinutes: 30, isActive: true, sortOrder };
}

function ServiceForm({
  initial,
  onCancel,
  onSubmit,
}: {
  initial: ServiceInput;
  onCancel: () => void;
  onSubmit: (input: ServiceInput) => void;
}) {
  const [form, setForm] = useState(initial);
  return (
    <tr className="border-b border-neutral-100 bg-neutral-50">
      <td className="px-4 py-3" colSpan={5}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <input
            placeholder="Hizmet adı"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="col-span-2 h-9 rounded border border-neutral-300 px-2 text-sm sm:col-span-2"
          />
          <input
            placeholder="Açıklama"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="col-span-2 h-9 rounded border border-neutral-300 px-2 text-sm sm:col-span-1"
          />
          <input
            type="number"
            placeholder="Fiyat"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
            className="h-9 rounded border border-neutral-300 px-2 text-sm"
          />
          <input
            type="number"
            placeholder="Dakika"
            value={form.durationMinutes}
            onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })}
            className="h-9 rounded border border-neutral-300 px-2 text-sm"
          />
        </div>
        <div className="mt-3 flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs text-neutral-600">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Yayında
          </label>
          <div className="flex gap-3 text-xs">
            <button onClick={onCancel} className="text-neutral-400">
              Vazgeç
            </button>
            <button onClick={() => onSubmit(form)} disabled={!form.name} className="font-medium text-neutral-900">
              Kaydet
            </button>
          </div>
        </div>
      </td>
    </tr>
  );
}

export function ServicesManager({ services, canDelete }: { services: Service[]; canDelete: boolean }) {
  const [items, setItems] = useState(services);
  const [editingId, setEditingId] = useState<string | "new" | null>(null);
  const [notice, setNotice] = useState<ActionResult<unknown> | null>(null);

  async function refresh() {
    // Simplest reliable refresh: re-fetch via a full page reload of server data.
    // Kept intentionally simple; admin traffic is low-volume here.
    window.location.reload();
  }

  async function handleCreate(input: ServiceInput) {
    const result = await createService(input);
    setNotice(result);
    if (result.ok) void refresh();
  }

  async function handleUpdate(id: string, input: ServiceInput) {
    const result = await updateService(id, input);
    setNotice(result);
    if (result.ok) void refresh();
  }

  async function handleDelete(id: string) {
    if (!confirm("Bu hizmet kalıcı olarak silinsin mi?")) return;
    const result = await deleteService(id);
    setNotice(result);
    if (result.ok) setItems((prev) => prev.filter((s) => s.id !== id));
  }

  return (
    <div>
      <Notice result={notice} onDismiss={() => setNotice(null)} />
      <div className="mb-3 flex justify-end">
        <button
          onClick={() => setEditingId("new")}
          className="flex h-9 items-center gap-2 rounded-md bg-neutral-900 px-3 text-sm text-white hover:opacity-90"
        >
          <Plus className="h-4 w-4" strokeWidth={1.5} /> Yeni Hizmet
        </button>
      </div>

      <div className="overflow-hidden rounded-md border border-neutral-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-left text-xs uppercase tracking-wide text-neutral-400">
              <th className="px-4 py-3 font-medium">Hizmet</th>
              <th className="px-4 py-3 font-medium">Süre</th>
              <th className="px-4 py-3 font-medium">Fiyat</th>
              <th className="px-4 py-3 font-medium">Durum</th>
              <th className="px-4 py-3 font-medium text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {editingId === "new" && (
              <ServiceForm initial={emptyForm(items.length)} onCancel={() => setEditingId(null)} onSubmit={handleCreate} />
            )}
            {items.map((service) =>
              editingId === service.id ? (
                <ServiceForm
                  key={service.id}
                  initial={{
                    name: service.name,
                    description: service.description ?? "",
                    price: Number(service.price),
                    durationMinutes: service.duration_minutes,
                    isActive: service.is_active,
                    sortOrder: service.sort_order,
                  }}
                  onCancel={() => setEditingId(null)}
                  onSubmit={(input) => handleUpdate(service.id, input)}
                />
              ) : (
                <tr key={service.id} className="border-b border-neutral-100 last:border-0">
                  <td className="px-4 py-3">
                    <p className="text-neutral-900">{service.name}</p>
                    {service.description && <p className="text-xs text-neutral-500">{service.description}</p>}
                  </td>
                  <td className="px-4 py-3 text-neutral-600">{service.duration_minutes} dk</td>
                  <td className="px-4 py-3 text-neutral-600">{priceFormatter.format(Number(service.price))}</td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-xs font-medium",
                        service.is_active ? "bg-emerald-100 text-emerald-800" : "bg-neutral-200 text-neutral-500",
                      )}
                    >
                      {service.is_active ? "Yayında" : "Pasif"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-xs">
                    <button onClick={() => setEditingId(service.id)} className="mr-3 text-neutral-600 hover:underline">
                      Düzenle
                    </button>
                    {canDelete && (
                      <button onClick={() => handleDelete(service.id)} className="text-red-600 hover:underline">
                        Sil
                      </button>
                    )}
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
