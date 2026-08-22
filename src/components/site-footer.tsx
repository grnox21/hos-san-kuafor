import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import { InstagramIcon } from "@/components/icons";
import { Container } from "@/components/ui/container";
import { Logo } from "@/components/logo";
import { siteConfig } from "@/lib/site-config";

const SITEMAP = [
  { href: "/#hizmetler", label: "Hizmetler" },
  { href: "/#hikaye", label: "Hakkımızda" },
  { href: "/#galeri", label: "Galeri" },
  { href: "/#ekip", label: "Ekibimiz" },
  { href: "/#konum", label: "Konum" },
  { href: "/randevu", label: "Randevu Al" },
];

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-ink text-ivory">
      <Container className="grid grid-cols-1 gap-16 py-20 sm:py-24 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          <Logo tone="ivory" />
          <p className="mt-8 max-w-sm text-balance font-display text-2xl italic text-ivory/80">
            Bahçeşehir&apos;in favori kuaförü — her randevu, kişiye özel bir bakım ritüeli.
          </p>
        </div>

        <div className="lg:col-span-3">
          <span className="eyebrow text-ivory/50">Sayfalar</span>
          <ul className="mt-6 space-y-3">
            {SITEMAP.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="link-underline text-sm text-ivory/90">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-4">
          <span className="eyebrow text-ivory/50">İletişim</span>
          <ul className="mt-6 space-y-4 text-sm text-ivory/90">
            <li className="flex gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 opacity-60" strokeWidth={1.25} />
              <span>
                {siteConfig.location.addressLine1}, {siteConfig.location.addressLine2}
                <br />
                {siteConfig.location.district}, {siteConfig.location.city}
              </span>
            </li>
            <li className="flex gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 opacity-60" strokeWidth={1.25} />
              <a href={`tel:${siteConfig.contact.phone}`} className="link-underline">
                {siteConfig.contact.phoneDisplay}
              </a>
            </li>
            <li className="flex gap-3">
              <InstagramIcon className="mt-0.5 h-4 w-4 shrink-0 opacity-60" />
              <a
                href={siteConfig.contact.instagram}
                target="_blank"
                rel="noreferrer noopener"
                className="link-underline"
              >
                Instagram&apos;da takip edin
              </a>
            </li>
          </ul>
        </div>
      </Container>

      <Container className="flex flex-col items-center justify-between gap-4 border-t border-ivory/10 py-8 text-xs text-ivory/50 sm:flex-row">
        <p>© {year} {siteConfig.brand.fullName}. Tüm hakları saklıdır.</p>
        <p>Esenyurt / İstanbul</p>
      </Container>
    </footer>
  );
}
