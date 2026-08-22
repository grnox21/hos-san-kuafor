/**
 * Real business data for San Coiffure (San Kuaför Bahçeşehir), sourced from
 * the salon's Google Business profile. Fields marked TODO are not present in
 * the source material and must be confirmed by the owner — they are also
 * editable later from Site Settings / Working Hours in the admin dashboard,
 * so nothing here is load-bearing for the business itself, only for the
 * initial seed shown before an admin edits it.
 */
export const siteConfig = {
  brand: {
    name: "San Coiffure",
    fullName: "San Kuaför Bahçeşehir",
    tagline: "Bahçeşehir'in Favori Kuaförü",
  },
  contact: {
    phone: "+90 532 419 29 33",
    phoneDisplay: "0532 419 29 33",
    whatsapp: "+905324192933",
    website: "https://sankuaforbahcesehir.com",
    // TODO(owner): confirm exact Instagram handle — not present in source data.
    instagram: "https://www.instagram.com/",
  },
  location: {
    addressLine1: "Koza Mahallesi, 1638. Sokak",
    addressLine2: "Crown Deluxe Çarşı Dükkanları",
    district: "Bahçeşehir, Esenyurt",
    city: "İstanbul",
    postalCode: "34538",
    country: "TR",
    countryLabel: "Türkiye",
    plusCode: "3M69+59 Esenyurt, İstanbul",
    // TODO(owner): confirm precise coordinates (decoded from the Plus Code /
    // Google Business listing) before relying on them for mapping precision.
    lat: 41.0387,
    lng: 28.6756,
    googleMapsUrl:
      "https://www.google.com/maps/search/?api=1&query=San+Kuaf%C3%B6r+Bah%C3%A7e%C5%9Fehir+Esenyurt+%C4%B0stanbul",
    googleMapsEmbedQuery: "San Kuaför Bahçeşehir, Koza Mahallesi 1638. Sokak, Crown Deluxe Çarşı Dükkanları, Esenyurt, İstanbul",
  },
  reviews: {
    rating: 4.8,
    count: 860,
    // A real, verified excerpt from the salon's Google reviews.
    featured: {
      text: "I was there last week for haircut, hair color, and keratin therapy, and Can did a great job on my hair.",
      // Original author name not disclosed in source data.
      context: "Google Business review",
    },
  },
  hours: {
    // TODO(owner): only "open, closes 8:00 PM" was visible in the source
    // listing for the current day — full weekly hours were not provided.
    // Seeded with a conventional Turkish kuaför schedule; edit freely from
    // Working Hours in the dashboard before launch.
    note: "Pazar günleri kapalıyız",
    weekly: [
      { day: "Pazartesi", open: "09:00", close: "20:00", closed: false },
      { day: "Salı", open: "09:00", close: "20:00", closed: false },
      { day: "Çarşamba", open: "09:00", close: "20:00", closed: false },
      { day: "Perşembe", open: "09:00", close: "20:00", closed: false },
      { day: "Cuma", open: "09:00", close: "20:00", closed: false },
      { day: "Cumartesi", open: "09:00", close: "20:00", closed: false },
      { day: "Pazar", open: "", close: "", closed: true },
    ],
  },
  category: "Kuaför Salonu",
} as const;

export type SiteConfig = typeof siteConfig;
