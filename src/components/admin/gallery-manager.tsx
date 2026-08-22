"use client";

import { useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { GalleryImage } from "@/lib/supabase/types";
import type { ActionResult } from "@/lib/admin/action-result";
import { GALLERY_PAGES, deleteGalleryImage, updateGalleryImagePages, uploadGalleryImage } from "@/lib/admin/actions/gallery";
import { getPublicStorageUrl } from "@/lib/supabase/storage";
import { Notice } from "@/components/admin/notice";
import { cn } from "@/lib/utils";

export function GalleryManager({ images, canDelete }: { images: GalleryImage[]; canDelete: boolean }) {
  const [notice, setNotice] = useState<ActionResult<unknown> | null>(null);
  const [pendingPages, setPendingPages] = useState<string[]>(["gallery"]);
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleUpload(file: File) {
    setUploading(true);
    const formData = new FormData();
    formData.set("file", file);
    const result = await uploadGalleryImage(formData, pendingPages, "");
    setUploading(false);
    setNotice(result);
    if (result.ok) window.location.reload();
  }

  function togglePage(imageId: string, currentPages: string[], page: string) {
    const next = currentPages.includes(page) ? currentPages.filter((p) => p !== page) : [...currentPages, page];
    void updateGalleryImagePages(imageId, next).then((result) => {
      setNotice(result);
      if (result.ok) window.location.reload();
    });
  }

  return (
    <div>
      <Notice result={notice} onDismiss={() => setNotice(null)} />

      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-md border border-neutral-200 bg-white p-4">
        <span className="text-xs text-neutral-500">Yeni görsel hangi sayfa(lar)da görünsün:</span>
        {GALLERY_PAGES.map((p) => (
          <label key={p.value} className="flex items-center gap-1.5 text-xs text-neutral-700">
            <input
              type="checkbox"
              checked={pendingPages.includes(p.value)}
              onChange={(e) =>
                setPendingPages((prev) => (e.target.checked ? [...prev, p.value] : prev.filter((v) => v !== p.value)))
              }
            />
            {p.label}
          </label>
        ))}
        <button
          onClick={() => fileInput.current?.click()}
          disabled={uploading}
          className="ml-auto flex h-9 items-center gap-2 rounded-md bg-neutral-900 px-3 text-sm text-white disabled:opacity-50"
        >
          <Plus className="h-4 w-4" strokeWidth={1.5} /> {uploading ? "Yükleniyor…" : "Görsel Yükle"}
        </button>
        <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])} />
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {images.map((img) => (
          <div key={img.id} className="overflow-hidden rounded-md border border-neutral-200 bg-white">
            <div className="aspect-square bg-neutral-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={getPublicStorageUrl("gallery", img.storage_path)} alt={img.alt_text ?? ""} className="h-full w-full object-cover" />
            </div>
            <div className="p-3">
              <div className="flex flex-wrap gap-1.5">
                {GALLERY_PAGES.map((p) => (
                  <button
                    key={p.value}
                    onClick={() => togglePage(img.id, img.pages, p.value)}
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px]",
                      img.pages.includes(p.value) ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300 text-neutral-500",
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              {canDelete && (
                <button
                  onClick={async () => {
                    if (!confirm("Bu görsel silinsin mi?")) return;
                    const result = await deleteGalleryImage(img.id, img.storage_path);
                    setNotice(result);
                    if (result.ok) window.location.reload();
                  }}
                  className="mt-2 flex items-center gap-1 text-[11px] text-red-600"
                >
                  <Trash2 className="h-3 w-3" /> Sil
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      {images.length === 0 && <p className="text-sm text-neutral-500">Henüz görsel yok.</p>}
    </div>
  );
}
