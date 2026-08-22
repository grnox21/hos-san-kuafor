import type { Metadata } from "next";
import { Bodoni_Moda, Manrope } from "next/font/google";
import { MotionConfig } from "framer-motion";
import { siteConfig } from "@/lib/site-config";
import "./globals.css";

const bodoni = Bodoni_Moda({
  variable: "--font-bodoni",
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const siteUrl = "https://sankuaforbahcesehir.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteConfig.brand.name} | ${siteConfig.brand.fullName}`,
    template: `%s | ${siteConfig.brand.name}`,
  },
  description:
    "Bahçeşehir'de saç kesimi, renklendirme ve keratin bakımında dört elle çalışan, randevulu ve butik bir kuaför deneyimi.",
  keywords: [
    "Bahçeşehir kuaför",
    "Esenyurt kuaför",
    "San Kuaför Bahçeşehir",
    "kadın kuaförü Bahçeşehir",
    "saç rengi Bahçeşehir",
    "keratin bakım İstanbul",
  ],
  authors: [{ name: siteConfig.brand.fullName }],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "tr_TR",
    url: siteUrl,
    siteName: siteConfig.brand.name,
    title: `${siteConfig.brand.name} — ${siteConfig.brand.tagline}`,
    description:
      "Bahçeşehir'de saç kesimi, renklendirme, keratin ve özel gün bakımında butik stüdyo deneyimi.",
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.brand.name} — ${siteConfig.brand.tagline}`,
    description: "Bahçeşehir'in butik kuaförü.",
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${bodoni.variable} ${manrope.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-ivory text-ink">
        {/* Framer Motion transforms don't respect the CSS prefers-reduced-motion
            override in globals.css (they're JS-driven, not @keyframes) — this
            makes every motion.* component honor the OS setting directly. */}
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </body>
    </html>
  );
}
