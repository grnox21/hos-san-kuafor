import type { Metadata } from "next";

// See galeri/layout.tsx — same reasoning: page.tsx became a Client
// Component (live services/staff/availability), so metadata moved here.
export const metadata: Metadata = {
  title: "Randevu Al",
  description: "San Coiffure Bahçeşehir'de birkaç adımda randevunuzu oluşturun.",
};

export default function BookingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
