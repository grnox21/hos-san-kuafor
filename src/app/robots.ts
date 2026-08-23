import type { MetadataRoute } from "next";

// Static export: content never changes at runtime, so render once at build time.
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: "/admin" },
    ],
    sitemap: "https://sankuaforbahcesehir.com/sitemap.xml",
  };
}
