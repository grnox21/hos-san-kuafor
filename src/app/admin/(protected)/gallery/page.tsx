import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { GalleryManager } from "@/components/admin/gallery-manager";

export const metadata: Metadata = { title: "Galeri" };

export default async function GalleryPage() {
  const admin = await requireAdmin(["owner", "admin"]);
  const supabase = await createClient();
  const { data } = await supabase.from("gallery_images").select("*").order("sort_order");

  return (
    <div>
      <h1 className="font-display text-2xl text-neutral-900">Galeri</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Görselleri yükleyin ve hangi genel sayfalarda görüneceklerini seçin. Ana sayfadaki &ldquo;Seçilmiş
        Çalışmalar&rdquo; şeridi buradan yönetilmez — kasıtlı olarak koda gömülüdür.
      </p>
      <div className="mt-8">
        <GalleryManager images={data ?? []} canDelete={admin.role === "owner"} />
      </div>
    </div>
  );
}
