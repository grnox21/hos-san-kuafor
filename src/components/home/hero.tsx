"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import { EASE_EDITORIAL } from "@/lib/motion";
import { siteConfig } from "@/lib/site-config";

const line = {
  hidden: { opacity: 0, y: 40 },
  show: (delay: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 1.1, ease: EASE_EDITORIAL, delay },
  }),
};

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });

  const opacity = useTransform(scrollYProgress, [0, 0.9], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.94]);
  const y = useTransform(scrollYProgress, [0, 1], [0, 80]);

  return (
    <section ref={ref} className="relative h-[100dvh] min-h-[640px] w-full overflow-hidden bg-ink">
      <motion.div style={{ opacity, scale, y }} className="absolute inset-0">
        <picture>
          <source media="(min-width: 768px)" srcSet="/images/hero-desktop.webp" />
          <img
            src="/images/hero-mobile.webp"
            alt="San Coiffure — Bahçeşehir'de butik saç bakımı stüdyosu, saç rüzgarda hareket ederken kadranlı ayna önünde çekilmiş editoryal siyah beyaz portre"
            className="hero-image h-full w-full object-cover object-[65%_20%] md:object-[70%_center]"
            fetchPriority="high"
            loading="eager"
            decoding="async"
          />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-ink/40 md:from-ink/70 md:via-transparent md:to-ink/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink/50 via-transparent to-transparent md:from-ink/40" />
      </motion.div>

      <Container className="relative z-10 flex h-full flex-col justify-end pb-16 sm:pb-20 md:justify-center md:pb-0">
        <div className="max-w-xl text-ivory md:max-w-2xl">
          <motion.div initial="hidden" animate="show" custom={0.2} variants={line}>
            <span className="eyebrow text-ivory/70">{siteConfig.brand.fullName}</span>
          </motion.div>

          <div className="mt-4 overflow-hidden">
            <motion.h1
              initial="hidden"
              animate="show"
              custom={0.4}
              variants={line}
              className="font-display text-[clamp(2.75rem,8vw,5.5rem)] leading-[0.98] tracking-[-0.01em]"
            >
              Zamansız bir
              <br />
              <span className="italic">güzellik</span> ritüeli
            </motion.h1>
          </div>

          <motion.p
            initial="hidden"
            animate="show"
            custom={0.65}
            variants={line}
            className="mt-6 max-w-md text-balance text-[15px] leading-relaxed text-ivory/80 sm:text-base"
          >
            {siteConfig.brand.tagline} — saç kesimi, renklendirme ve keratin bakımında
            kişiye özel, randevulu bir stüdyo deneyimi.
          </motion.p>

          <motion.div
            initial="hidden"
            animate="show"
            custom={0.85}
            variants={line}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <Button href="/randevu" variant="solid">
              Randevu Al
            </Button>
            <Button href="/#hizmetler" variant="outline-light" icon={false}>
              Hizmetleri Gör
            </Button>
          </motion.div>
        </div>
      </Container>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4, duration: 1 }}
        className="absolute inset-x-0 bottom-6 z-10 hidden justify-center md:flex"
        aria-hidden
      >
        <ChevronDown className="h-5 w-5 animate-bounce text-ivory/70" strokeWidth={1.25} />
      </motion.div>
    </section>
  );
}
