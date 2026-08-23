"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRequireRole } from "@/lib/admin/use-admin";
import { GalleryManager } from "@/components/admin/gallery-manager";
import type { GalleryImage } from "@/lib/supabase/types";

export default function GalleryPage() {
  const admin = useRequireRole(["owner", "admin"]);
  const [images, setImages] = useState<GalleryImage[]>([]);

  useEffect(() => {
    createClient()
      .from("gallery_images")
      .select("*")
      .order("sort_order")
      .then(({ data }) => setImages(data ?? []));
  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">Galeri</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Görselleri yükleyin ve hangi genel sayfalarda görüneceklerini seçin. Ana sayfadaki &ldquo;Seçilmiş
        Çalışmalar&rdquo; şeridi buradan yönetilmez — kasıtlı olarak koda gömülüdür.
      </p>
      <div className="mt-8">
        <GalleryManager images={images} canDelete={admin.role === "owner"} />
      </div>
    </div>
  );
}
