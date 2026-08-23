import type { Metadata } from "next";

// Kept as a thin Server Component so the per-page <title>/description are
// still baked into the static HTML at build time, even though page.tsx
// itself had to become a Client Component (it fetches gallery images live —
// see the comment there).
export const metadata: Metadata = {
  title: "Galeri",
  description: "San Coiffure Bahçeşehir'den saç ve stüdyo görselleri.",
};

export default function GalleryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
