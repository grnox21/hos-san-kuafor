"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/section";
import { Button } from "@/components/ui/button";
import { fadeUp, viewportOnce, EASE_EDITORIAL } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type ServiceItem = {
  name: string;
  description: string;
  price: number;
  durationMinutes: number;
};

const SERVICES: ServiceItem[] = [
  { name: "Saç Kesimi", description: "Yüz hattınıza göre kişiselleştirilmiş kesim.", price: 800, durationMinutes: 45 },
  { name: "Saç Rengi", description: "Dip boyası, combé ve balyaj uygulamaları.", price: 1800, durationMinutes: 120 },
  { name: "Keratin Bakım", description: "Pürüzsüz ve dayanıklı sonuç için yoğun bakım.", price: 3500, durationMinutes: 150 },
  { name: "Fön & Şekillendirme", description: "Günlük veya özel gün için profesyonel fön.", price: 500, durationMinutes: 40 },
  { name: "Gelin & Özel Gün Saçı", description: "Prova dahil, öze güne özel tasarım.", price: 4500, durationMinutes: 120 },
  { name: "Bakım Kürü", description: "Yıpranmış saçlar için onarıcı bakım.", price: 900, durationMinutes: 45 },
];

const priceFormatter = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 });

export function Services() {
  const [active, setActive] = useState(0);

  return (
    <section id="hizmetler" className="bg-ink py-24 text-ivory sm:py-28 lg:py-36">
      <Container>
        <motion.div initial="hidden" whileInView="show" viewport={viewportOnce} variants={fadeUp}>
          <Eyebrow className="text-ivory/50">Hizmetlerimiz</Eyebrow>
          <h2 className="mt-4 max-w-lg font-display text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.05]">
            Her randevu, size özel bir bakım planı ile başlar.
          </h2>
        </motion.div>

        <div className="mt-16 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-7">
            {SERVICES.map((service, i) => (
              <button
                key={service.name}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                className={cn(
                  "group flex w-full items-baseline gap-6 border-t border-ivory/15 py-6 text-left transition-colors duration-500",
                  "last:border-b",
                  active === i ? "text-ivory" : "text-ivory/55 hover:text-ivory/85",
                )}
              >
                <span className="eyebrow w-8 shrink-0 tabular-nums text-ivory/40">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="flex-1">
                  <span className="font-display text-2xl sm:text-3xl">{service.name}</span>
                </span>
                <span className="hidden shrink-0 text-sm text-ivory/50 sm:block">
                  {service.durationMinutes} dk
                </span>
                <span className="shrink-0 font-sans text-sm tabular-nums">
                  {priceFormatter.format(service.price)}
                </span>
              </button>
            ))}
            <div className="mt-10">
              <Button href="/randevu">Randevu Al</Button>
            </div>
          </div>

          <div className="relative hidden overflow-hidden rounded-[2px] border border-ivory/10 bg-charcoal lg:col-span-5 lg:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/services-craft.webp"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover opacity-40"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/80 to-charcoal/50" />
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.6, ease: EASE_EDITORIAL }}
                className="relative z-10 flex h-full flex-col justify-between p-10"
              >
                <span className="eyebrow text-ivory/40">
                  {String(active + 1).padStart(2, "0")} / {String(SERVICES.length).padStart(2, "0")}
                </span>
                <div>
                  <p className="font-display text-4xl italic leading-tight text-ivory/95">
                    {SERVICES[active].name}
                  </p>
                  <p className="mt-4 max-w-xs text-sm leading-relaxed text-ivory/60">
                    {SERVICES[active].description}
                  </p>
                  <div className="mt-8 flex items-center gap-6 text-sm text-ivory/50">
                    <span>{SERVICES[active].durationMinutes} dakika</span>
                    <span className="h-1 w-1 rounded-full bg-ivory/30" />
                    <span>{priceFormatter.format(SERVICES[active].price)}</span>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </Container>
    </section>
  );
}
