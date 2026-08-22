import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/section";
import { BookingWizard } from "@/components/booking/booking-wizard";
import { getActiveServices, getActiveStaff } from "@/lib/supabase/queries";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Randevu Al",
  description: "San Coiffure Bahçeşehir'de birkaç adımda randevunuzu oluşturun.",
};

export default async function BookingPage() {
  const [services, staff] = await Promise.all([getActiveServices(), getActiveStaff()]);

  return (
    <div className="bg-ivory pt-32 pb-24 sm:pt-40 sm:pb-32">
      <Container size="narrow">
        <Eyebrow>Randevu</Eyebrow>
        <h1 className="mt-4 max-w-lg font-display text-[clamp(2rem,5vw,3.25rem)] leading-[1.05] text-ink">
          Size uygun zamanı birlikte bulalım.
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-stone-600">
          Hizmet, uzman ve saat seçin — onay birkaç saniye içinde tamamlanır. Tercih ederseniz{" "}
          <a href={`tel:${siteConfig.contact.phone}`} className="link-underline">
            bizi arayarak
          </a>{" "}
          da randevu oluşturabilirsiniz.
        </p>

        <div className="mt-14">
          <BookingWizard services={services} staff={staff} />
        </div>
      </Container>
    </div>
  );
}
