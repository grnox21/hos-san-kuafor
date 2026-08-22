"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/section";
import { fadeUp, viewportOnce, staggerContainer } from "@/lib/motion";

const FEATURES = [
  { title: "Özel İlgi", description: "Her randevu tek bir uzmanla, baştan sona kesintisiz." },
  { title: "Mahremiyet", description: "Sakin, ferah bir stüdyoda kendinize ayrılan zaman." },
  { title: "Uzmanlık", description: "Deneyimli ekip, güncel teknik ve kaliteli ürünler." },
  { title: "Detaya Özen", description: "Danışmadan son dokunuşa kadar titiz bir süreç." },
];

export function SalonExperience() {
  return (
    <section className="bg-ivory py-24 sm:py-28 lg:py-36">
      <Container>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <motion.div
            initial={{ opacity: 0, scale: 1.04 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={viewportOnce}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative aspect-[4/5] overflow-hidden rounded-[2px] lg:col-span-5"
          >
            <Image
              src="/images/hero-desktop.webp"
              alt="San Coiffure stüdyosunda brüt pirinç kemerli ayna ve mermer konsol"
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover object-[15%_35%]"
              loading="lazy"
            />
          </motion.div>

          <div className="lg:col-span-6 lg:col-start-7">
            <motion.div initial="hidden" whileInView="show" viewport={viewportOnce} variants={fadeUp}>
              <Eyebrow>Stüdyo Deneyimi</Eyebrow>
              <h2 className="mt-4 text-balance font-display text-[clamp(1.75rem,4vw,2.75rem)] leading-[1.1] text-ink">
                Sadece bir kesim değil; kendinize ayrılmış bir mola.
              </h2>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={viewportOnce}
              variants={staggerContainer(0.1)}
              className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2"
            >
              {FEATURES.map((feature) => (
                <motion.div key={feature.title} variants={fadeUp} className="border-t border-hairline pt-5">
                  <h3 className="font-display text-lg text-ink">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600">{feature.description}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
      </Container>
    </section>
  );
}
