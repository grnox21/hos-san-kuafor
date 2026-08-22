"use client";

import { useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import type { Customer } from "@/lib/supabase/types";
import type { ActionResult } from "@/lib/admin/action-result";
import { deleteAllCustomers, deleteCustomer } from "@/lib/admin/actions/customers";
import { Notice } from "@/components/admin/notice";

type Row = Customer & { appointmentCount: number };

function normalizePhone(v: string) {
  return v.replace(/[\s()-]/g, "");
}

export function CustomersTable({ customers, canDelete }: { customers: Row[]; canDelete: boolean }) {
  const [items, setItems] = useState(customers);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState<ActionResult<unknown> | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    const qPhone = normalizePhone(q);
    return items.filter(
      (c) => c.full_name.toLowerCase().includes(q) || normalizePhone(c.phone).includes(qPhone) || (c.email ?? "").toLowerCase().includes(q),
    );
  }, [items, search]);

  async function handleDelete(id: string) {
    if (!confirm("Bu müşteri silinsin mi? Geçmiş randevuları etkilenmez.")) return;
    const result = await deleteCustomer(id);
    setNotice(result);
    if (result.ok) setItems((prev) => prev.filter((c) => c.id !== id));
  }

  async function handleDeleteAll() {
    if (!confirm("Tüm müşteriler kalıcı olarak silinsin mi?")) return;
    const result = await deleteAllCustomers();
    setNotice(result);
    if (result.ok) setItems([]);
  }

  return (
    <div>
      <Notice result={notice} onDismiss={() => setNotice(null)} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          placeholder="İsim, telefon veya e-posta ile ara…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-10 w-full max-w-xs rounded-md border border-neutral-300 px-3 text-sm focus:border-neutral-900 focus:outline-none"
        />
        {canDelete && items.length > 0 && (
          <button onClick={handleDeleteAll} className="flex items-center gap-2 self-start text-xs text-red-600 hover:underline sm:self-auto">
            <Trash2 className="h-3.5 w-3.5" /> Tümünü Sil
          </button>
        )}
      </div>

      <div className="mt-4 overflow-x-auto rounded-md border border-neutral-200 bg-white">
        {filtered.length === 0 ? (
          <p className="p-8 text-sm text-neutral-500">Kayıt bulunamadı.</p>
        ) : (
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-left text-xs uppercase tracking-wide text-neutral-400">
                <th className="px-4 py-3 font-medium">Ad Soyad</th>
                <th className="px-4 py-3 font-medium">Telefon</th>
                <th className="px-4 py-3 font-medium">E-posta</th>
                <th className="px-4 py-3 font-medium">Randevu</th>
                <th className="px-4 py-3 font-medium">Kayıt</th>
                {canDelete && <th className="px-4 py-3" />}
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className="border-b border-neutral-100 last:border-0">
                  <td className="px-4 py-3 text-neutral-900">{c.full_name}</td>
                  <td className="px-4 py-3 text-neutral-600">{c.phone}</td>
                  <td className="px-4 py-3 text-neutral-600">{c.email ?? "—"}</td>
                  <td className="px-4 py-3 text-neutral-600">{c.appointmentCount}</td>
                  <td className="px-4 py-3 text-neutral-500">{new Date(c.created_at).toLocaleDateString("tr-TR")}</td>
                  {canDelete && (
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => handleDelete(c.id)} className="text-xs text-red-600 hover:underline">
                        Sil
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
