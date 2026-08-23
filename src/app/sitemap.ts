import type { MetadataRoute } from "next";

const siteUrl = "https://sankuaforbahcesehir.com";

// Static export: content never changes at runtime, so render once at build time.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: siteUrl, lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/randevu`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.9 },
    { url: `${siteUrl}/galeri`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.6 },
  ];
}
