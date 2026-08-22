import { Hero } from "@/components/home/hero";
import { BrandStory } from "@/components/home/brand-story";
import { Services } from "@/components/home/services";
import { SalonExperience } from "@/components/home/salon-experience";
import { SelectedWork } from "@/components/home/selected-work";
import { Team } from "@/components/home/team";
import { Testimonials } from "@/components/home/testimonials";
import { Location } from "@/components/home/location";
import { FinalCta } from "@/components/home/final-cta";
import { siteConfig } from "@/lib/site-config";

export default function Home() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "HairSalon",
    name: siteConfig.brand.fullName,
    alternateName: siteConfig.brand.name,
    image: "https://sankuaforbahcesehir.com/images/hero-desktop.webp",
    telephone: siteConfig.contact.phone,
    priceRange: "₺₺",
    address: {
      "@type": "PostalAddress",
      streetAddress: `${siteConfig.location.addressLine1}, ${siteConfig.location.addressLine2}`,
      addressLocality: siteConfig.location.district,
      addressRegion: siteConfig.location.city,
      postalCode: siteConfig.location.postalCode,
      addressCountry: siteConfig.location.country,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: siteConfig.location.lat,
      longitude: siteConfig.location.lng,
    },
    url: siteConfig.contact.website,
    sameAs: [siteConfig.contact.instagram],
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: siteConfig.reviews.rating,
      reviewCount: siteConfig.reviews.count,
    },
    openingHoursSpecification: siteConfig.hours.weekly
      .filter((d) => !d.closed)
      .map((d) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: d.day,
        opens: d.open,
        closes: d.close,
      })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Hero />
      <BrandStory />
      <Services />
      <SalonExperience />
      <SelectedWork />
      <Team />
      <Testimonials />
      <Location />
      <FinalCta />
    </>
  );
}
