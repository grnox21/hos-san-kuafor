"use client";

import { motion } from "framer-motion";
import { Clock, MapPin, MessageCircle, Phone } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/section";
import { Button } from "@/components/ui/button";
import { fadeUp, viewportOnce } from "@/lib/motion";
import { siteConfig } from "@/lib/site-config";

export function Location() {
  const mapSrc = `https://www.google.com/maps?q=${encodeURIComponent(
    siteConfig.location.googleMapsEmbedQuery,
  )}&output=embed`;

  return (
    <section id="konum" className="bg-ivory py-24 sm:py-28 lg:py-36">
      <Container>
        <motion.div initial="hidden" whileInView="show" viewport={viewportOnce} variants={fadeUp}>
          <Eyebrow>Konum</Eyebrow>
          <h2 className="mt-4 max-w-lg font-display text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.05] text-ink">
            Bizi ziyaret edin.
          </h2>
        </motion.div>

        <div className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={viewportOnce}
            variants={fadeUp}
            className="space-y-8 lg:col-span-4"
          >
            <div className="flex gap-4 border-t border-hairline pt-6">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-ink/70" strokeWidth={1.25} />
              <div>
                <h3 className="font-display text-lg text-ink">Adres</h3>
                <p className="mt-1 text-sm leading-relaxed text-stone-600">
                  {siteConfig.location.addressLine1}
                  <br />
                  {siteConfig.location.addressLine2}
                  <br />
                  {siteConfig.location.district}, {siteConfig.location.city}{" "}
                  {siteConfig.location.postalCode}
                </p>
              </div>
            </div>

            <div className="flex gap-4 border-t border-hairline pt-6">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-ink/70" strokeWidth={1.25} />
              <div>
                <h3 className="font-display text-lg text-ink">Çalışma Saatleri</h3>
                <ul className="mt-1 space-y-0.5 text-sm text-stone-600">
                  {siteConfig.hours.weekly.map((day) => (
                    <li key={day.day} className="flex justify-between gap-6">
                      <span>{day.day}</span>
                      <span className={day.closed ? "text-stone-400" : ""}>
                        {day.closed ? "Kapalı" : `${day.open} – ${day.close}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex gap-4 border-t border-hairline pt-6">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-ink/70" strokeWidth={1.25} />
              <div>
                <h3 className="font-display text-lg text-ink">İletişim</h3>
                <a href={`tel:${siteConfig.contact.phone}`} className="link-underline mt-1 block text-sm text-stone-600">
                  {siteConfig.contact.phoneDisplay}
                </a>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-4">
              <Button href={siteConfig.location.googleMapsUrl} size="sm" variant="outline">
                Yol Tarifi Al
              </Button>
              <Button
                href={`https://wa.me/${siteConfig.contact.whatsapp.replace("+", "")}`}
                size="sm"
                variant="ghost"
                icon={false}
              >
                <MessageCircle className="mr-2 inline h-4 w-4" strokeWidth={1.5} />
                WhatsApp
              </Button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 1.02 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={viewportOnce}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            className="group relative aspect-[4/3] overflow-hidden rounded-[2px] border border-hairline lg:col-span-8 lg:aspect-auto"
          >
            <iframe
              src={mapSrc}
              title="San Coiffure konum haritası"
              loading="lazy"
              className="h-full min-h-[380px] w-full grayscale transition-[filter] duration-700 group-hover:grayscale-0"
              style={{ border: 0 }}
              referrerPolicy="no-referrer-when-downgrade"
            />
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
