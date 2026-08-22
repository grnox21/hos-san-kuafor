"use client";

import { motion } from "framer-motion";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/section";
import { fadeUp, viewportOnce } from "@/lib/motion";

/**
 * "Selected Work" — per spec §j, this strip is intentionally fixed in code,
 * never editable from the admin dashboard. Swap the `image` fields below for
 * real campaign photography (same visual universe as the hero) when
 * available; until then each tile renders a restrained typographic plate
 * rather than a placeholder stock photo.
 */
const WORK: { label: string; image?: string }[] = [
  { label: "Kesim" },
  { label: "Renk" },
  { label: "Keratin Bakım" },
  { label: "Şekillendirme" },
  { label: "Özel Gün" },
];

export function SelectedWork() {
  return (
    <section id="secilmis-calismalar" className="bg-ivory py-24 sm:py-28 lg:py-36">
      <Container size="full">
        <Container>
          <motion.div initial="hidden" whileInView="show" viewport={viewportOnce} variants={fadeUp}>
            <Eyebrow>Seçilmiş Çalışmalar</Eyebrow>
            <h2 className="mt-4 max-w-lg font-display text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.05] text-ink">
              San Coiffure imzası.
            </h2>
          </motion.div>
        </Container>

        <div className="mt-14 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 sm:px-8 lg:px-12 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {WORK.map((item, i) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={viewportOnce}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: i * 0.06 }}
              className="group relative flex aspect-[3/4] w-[70vw] shrink-0 snap-start items-end overflow-hidden rounded-[2px] bg-charcoal sm:w-[38vw] lg:w-[22vw]"
            >
              {item.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.image} alt={item.label} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
              ) : (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 flex items-center justify-center font-display text-[5.5rem] italic text-ivory/10"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
              )}
              <span className="relative z-10 w-full bg-gradient-to-t from-ink/80 to-transparent p-6">
                <span className="eyebrow text-ivory/80">{item.label}</span>
              </span>
            </motion.div>
          ))}
        </div>
      </Container>
    </section>
  );
}
