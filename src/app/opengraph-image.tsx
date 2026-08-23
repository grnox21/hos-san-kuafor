import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/site-config";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
// Static export: this image never changes at runtime, so render it once at
// build time instead of on each request (which a static export can't do).
export const dynamic = "force-static";

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0b0b0a",
          color: "#faf8f4",
        }}
      >
        <div style={{ fontSize: 88, fontFamily: "serif", fontStyle: "italic", letterSpacing: 1 }}>San</div>
        <div style={{ marginTop: 18, fontSize: 20, letterSpacing: 8, textTransform: "uppercase", opacity: 0.7 }}>
          Coiffure · Bahçeşehir
        </div>
        <div style={{ marginTop: 40, fontSize: 24, opacity: 0.55 }}>{siteConfig.brand.tagline}</div>
      </div>
    ),
    { ...size },
  );
}
