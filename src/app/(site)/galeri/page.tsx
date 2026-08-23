"use client";

import { useEffect, useState } from "react";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/section";
import { getGalleryImagesForPage } from "@/lib/supabase/queries-client";
import { getPublicStorageUrl } from "@/lib/supabase/storage";
import type { GalleryImage } from "@/lib/supabase/types";

export default function GalleryPage() {
  // Client-fetched for the same reason as Team (see team.tsx): a static
  // export has no server to re-run a build-time query on each visit.
  const [images, setImages] = useState<GalleryImage[]>([]);

  useEffect(() => {
    getGalleryImagesForPage("gallery").then(setImages);
  }, []);

  return (
    <div className="bg-ivory pt-32 pb-24 sm:pt-40 sm:pb-32">
      <Container>
        <Eyebrow>Galeri</Eyebrow>
        <h1 className="mt-4 max-w-lg font-display text-[clamp(2rem,5vw,3.25rem)] leading-[1.05] text-ink">
          Stüdyodan kareler.
        </h1>

        {images.length === 0 ? (
          <div className="mt-16 border-t border-hairline py-16 text-center">
            <p className="font-display text-2xl italic text-stone-600">Görseller yakında burada.</p>
            <p className="mx-auto mt-3 max-w-sm text-sm text-stone-600">
              Stüdyo yönetim panelinden eklenen görseller bu sayfada yayınlanır.
            </p>
          </div>
        ) : (
          <div className="mt-14 columns-1 gap-4 sm:columns-2 lg:columns-3">
            {images.map((img) => (
              <div key={img.id} className="mb-4 break-inside-avoid overflow-hidden rounded-[2px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getPublicStorageUrl("gallery", img.storage_path)}
                  alt={img.alt_text ?? "San Coiffure galeri görseli"}
                  className="w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.02]"
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        )}
      </Container>
    </div>
  );
}
