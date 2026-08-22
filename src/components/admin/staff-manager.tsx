"use client";

import { useRef, useState } from "react";
import { Plus, Trash2, Upload, KeyRound, X } from "lucide-react";
import type { StaffMember, StaffPhoto } from "@/lib/supabase/types";
import type { ActionResult } from "@/lib/admin/action-result";
import {
  createStaff,
  createStaffLogin,
  deleteStaff,
  deleteStaffPhoto,
  updateStaff,
  uploadStaffGalleryPhoto,
  uploadStaffProfilePhoto,
  type StaffInput,
} from "@/lib/admin/actions/staff";
import { getPublicStorageUrl } from "@/lib/supabase/storage";
import { Notice } from "@/components/admin/notice";

function slugify(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9ığüşöç\s-]/gi, "")
    .replace(/[ığüşöç]/g, (c) => ({ ı: "i", ğ: "g", ü: "u", ş: "s", ö: "o", ç: "c" })[c] ?? c)
    .replace(/\s+/g, "-");
}

function emptyForm(sortOrder: number): StaffInput {
  return { name: "", slug: "", specialty: "", bio: "", contactNumber: "", isActive: true, sortOrder };
}

function StaffFormModal({
  initial,
  onCancel,
  onSubmit,
}: {
  initial: StaffInput;
  onCancel: () => void;
  onSubmit: (input: StaffInput) => void;
}) {
  const [form, setForm] = useState(initial);
  const [slugTouched, setSlugTouched] = useState(!!initial.slug);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-md bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-lg text-neutral-900">Ekip Üyesi</h2>
          <button onClick={onCancel}>
            <X className="h-5 w-5 text-neutral-400" strokeWidth={1.5} />
          </button>
        </div>
        <div className="space-y-3">
          <input
            placeholder="Ad Soyad"
            value={form.name}
            onChange={(e) => {
              const name = e.target.value;
              setForm((f) => ({ ...f, name, slug: slugTouched ? f.slug : slugify(name) }));
            }}
            className="h-10 w-full rounded-md border border-neutral-300 px-3 text-sm"
          />
          <input
            placeholder="slug (ör. ayse-yilmaz)"
            value={form.slug}
            onChange={(e) => {
              setSlugTouched(true);
              setForm({ ...form, slug: e.target.value });
            }}
            className="h-10 w-full rounded-md border border-neutral-300 px-3 text-sm"
          />
          <input
            placeholder="Uzmanlık (ör. Renk Uzmanı)"
            value={form.specialty}
            onChange={(e) => setForm({ ...form, specialty: e.target.value })}
            className="h-10 w-full rounded-md border border-neutral-300 px-3 text-sm"
          />
          <textarea
            placeholder="Kısa biyografi"
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            rows={3}
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
          <input
            placeholder="Telefon"
            value={form.contactNumber}
            onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
            className="h-10 w-full rounded-md border border-neutral-300 px-3 text-sm"
          />
          <label className="flex items-center gap-2 text-xs text-neutral-600">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Herkese açık sayfalarda göster
          </label>
        </div>
        <button
          onClick={() => onSubmit(form)}
          disabled={!form.name || !form.slug}
          className="mt-6 flex h-11 w-full items-center justify-center rounded-md bg-neutral-900 text-sm text-white disabled:opacity-50"
        >
          Kaydet
        </button>
      </div>
    </div>
  );
}

function LoginModal({ staffId, onClose, onDone }: { staffId: string; onClose: () => void; onDone: (r: ActionResult) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-md bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg text-neutral-900">Giriş Hesabı Oluştur</h2>
          <button onClick={onClose}>
            <X className="h-5 w-5 text-neutral-400" strokeWidth={1.5} />
          </button>
        </div>
        <input
          placeholder="E-posta"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-3 h-10 w-full rounded-md border border-neutral-300 px-3 text-sm"
        />
        <input
          placeholder="Geçici şifre"
          type="text"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="h-10 w-full rounded-md border border-neutral-300 px-3 text-sm"
        />
        <button
          disabled={submitting || !email || password.length < 6}
          onClick={async () => {
            setSubmitting(true);
            const result = await createStaffLogin(staffId, email, password);
            setSubmitting(false);
            onDone(result);
          }}
          className="mt-4 flex h-11 w-full items-center justify-center rounded-md bg-neutral-900 text-sm text-white disabled:opacity-50"
        >
          Hesap Oluştur
        </button>
      </div>
    </div>
  );
}

export function StaffManager({
  staff,
  photos,
  staffIdsWithLogin,
  canDelete,
}: {
  staff: StaffMember[];
  photos: StaffPhoto[];
  staffIdsWithLogin: Set<string | null>;
  canDelete: boolean;
}) {
  const [notice, setNotice] = useState<ActionResult<unknown> | null>(null);
  const [modal, setModal] = useState<"new" | string | null>(null);
  const [loginModalFor, setLoginModalFor] = useState<string | null>(null);
  const [galleryFor, setGalleryFor] = useState<string | null>(null);
  const fileInputs = useRef<Record<string, HTMLInputElement | null>>({});
  const galleryInputs = useRef<Record<string, HTMLInputElement | null>>({});

  function refresh() {
    window.location.reload();
  }

  async function handleSubmit(input: StaffInput, editing: string | null) {
    const result = editing ? await updateStaff(editing, input) : await createStaff(input);
    setNotice(result);
    setModal(null);
    if (result.ok) refresh();
  }

  async function handleDelete(id: string) {
    if (!confirm("Bu ekip üyesi kalıcı olarak silinsin mi? Fotoğrafları da silinecek.")) return;
    const result = await deleteStaff(id);
    setNotice(result);
    if (result.ok) refresh();
  }

  async function handleProfileUpload(id: string, file: File) {
    const formData = new FormData();
    formData.set("file", file);
    const result = await uploadStaffProfilePhoto(id, formData);
    setNotice(result);
    if (result.ok) refresh();
  }

  async function handleGalleryUpload(id: string, file: File) {
    const formData = new FormData();
    formData.set("file", file);
    const result = await uploadStaffGalleryPhoto(id, formData);
    setNotice(result);
    if (result.ok) refresh();
  }

  return (
    <div>
      <Notice result={notice} onDismiss={() => setNotice(null)} />
      <div className="mb-4 flex justify-end">
        <button
          onClick={() => setModal("new")}
          className="flex h-9 items-center gap-2 rounded-md bg-neutral-900 px-3 text-sm text-white hover:opacity-90"
        >
          <Plus className="h-4 w-4" strokeWidth={1.5} /> Yeni Ekip Üyesi
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {staff.map((member) => {
          const memberPhotos = photos.filter((p) => p.staff_id === member.id);
          const hasLogin = staffIdsWithLogin.has(member.id);
          return (
            <div key={member.id} className="rounded-md border border-neutral-200 bg-white p-4">
              <div className="flex gap-3">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full bg-neutral-100">
                  {member.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={member.photo_url} alt={member.name} className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-sm text-neutral-400">
                      {member.name.slice(0, 1)}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-neutral-900">{member.name}</p>
                  <p className="truncate text-xs text-neutral-500">{member.specialty}</p>
                  <span
                    className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${member.is_active ? "bg-emerald-100 text-emerald-800" : "bg-neutral-200 text-neutral-500"}`}
                  >
                    {member.is_active ? "Yayında" : "Pasif"}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <button onClick={() => setModal(member.id)} className="text-neutral-600 hover:underline">
                  Düzenle
                </button>
                <button onClick={() => fileInputs.current[member.id]?.click()} className="flex items-center gap-1 text-neutral-600 hover:underline">
                  <Upload className="h-3 w-3" /> Fotoğraf
                </button>
                <input
                  ref={(el) => {
                    fileInputs.current[member.id] = el;
                  }}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleProfileUpload(member.id, e.target.files[0])}
                />
                <button onClick={() => setGalleryFor(galleryFor === member.id ? null : member.id)} className="text-neutral-600 hover:underline">
                  Galeri ({memberPhotos.length})
                </button>
                {!hasLogin && (
                  <button onClick={() => setLoginModalFor(member.id)} className="flex items-center gap-1 text-neutral-600 hover:underline">
                    <KeyRound className="h-3 w-3" /> Hesap Aç
                  </button>
                )}
                {canDelete && (
                  <button onClick={() => handleDelete(member.id)} className="ml-auto text-red-600 hover:underline">
                    Sil
                  </button>
                )}
              </div>

              {galleryFor === member.id && (
                <div className="mt-3 border-t border-neutral-100 pt-3">
                  <div className="flex flex-wrap gap-2">
                    {memberPhotos.map((photo) => (
                      <div key={photo.id} className="group relative h-14 w-14 overflow-hidden rounded">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={getPublicStorageUrl("staff-photos", photo.storage_path)} alt="" className="h-full w-full object-cover" />
                        {canDelete && (
                          <button
                            onClick={async () => {
                              const result = await deleteStaffPhoto(photo.id, photo.storage_path);
                              setNotice(result);
                              if (result.ok) refresh();
                            }}
                            className="absolute inset-0 hidden items-center justify-center bg-black/50 text-white group-hover:flex"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      onClick={() => galleryInputs.current[member.id]?.click()}
                      className="flex h-14 w-14 items-center justify-center rounded border border-dashed border-neutral-300 text-neutral-400 hover:border-neutral-400"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                    <input
                      ref={(el) => {
                        galleryInputs.current[member.id] = el;
                      }}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && handleGalleryUpload(member.id, e.target.files[0])}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {modal === "new" && (
        <StaffFormModal initial={emptyForm(staff.length)} onCancel={() => setModal(null)} onSubmit={(input) => handleSubmit(input, null)} />
      )}
      {modal && modal !== "new" && (
        <StaffFormModal
          initial={(() => {
            const m = staff.find((s) => s.id === modal)!;
            return {
              name: m.name,
              slug: m.slug,
              specialty: m.specialty ?? "",
              bio: m.bio ?? "",
              contactNumber: m.contact_number ?? "",
              isActive: m.is_active,
              sortOrder: m.sort_order,
            };
          })()}
          onCancel={() => setModal(null)}
          onSubmit={(input) => handleSubmit(input, modal)}
        />
      )}
      {loginModalFor && (
        <LoginModal
          staffId={loginModalFor}
          onClose={() => setLoginModalFor(null)}
          onDone={(result) => {
            setNotice(result);
            setLoginModalFor(null);
            if (result.ok) refresh();
          }}
        />
      )}
    </div>
  );
}
