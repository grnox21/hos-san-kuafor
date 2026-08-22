"use client";

import { motion } from "framer-motion";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/section";
import { fadeUp, viewportOnce } from "@/lib/motion";
import { siteConfig } from "@/lib/site-config";

export function BrandStory() {
  return (
    <section id="hikaye" className="bg-ivory py-24 sm:py-28 lg:py-36">
      <Container>
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-8">
          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={viewportOnce}
            variants={fadeUp}
            className="lg:col-span-4"
          >
            <Eyebrow>Hikayemiz</Eyebrow>
            <p className="mt-6 text-sm leading-relaxed text-stone-600">
              {siteConfig.brand.fullName}, {siteConfig.location.district} sınırındaki
              butik stüdyosunda; her randevuyu bir gösteri değil, sakin ve özenli bir
              bakım anı olarak tasarlar.
            </p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={viewportOnce}
            variants={fadeUp}
            className="lg:col-span-8 lg:col-start-5"
          >
            <p className="text-balance font-display text-[clamp(1.75rem,4vw,3rem)] leading-[1.15] tracking-[-0.01em] text-ink">
              Güzellik, aceleye getirilmemesi gereken bir zanaattır. Bahçeşehir&apos;in
              gündelik temposundan kısa bir mola; ışığın, dokunun ve zamanın{" "}
              <span className="italic">size ayrıldığı</span> bir sandalye.
            </p>

            <div className="mt-12 grid grid-cols-2 gap-8 border-t border-hairline pt-8 sm:grid-cols-4">
              {[
                { value: `${siteConfig.reviews.rating}`, label: "Google Puanı" },
                { value: `${siteConfig.reviews.count}+`, label: "Değerlendirme" },
                { value: "6", label: "Uzmanlık Alanı" },
                { value: "1", label: "Butik Stüdyo" },
              ].map((stat) => (
                <div key={stat.label}>
                  <div className="font-display text-3xl text-ink sm:text-4xl">{stat.value}</div>
                  <div className="eyebrow mt-2 text-stone-600">{stat.label}</div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
