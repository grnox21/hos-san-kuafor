"use client";

import { Star } from "lucide-react";
import { motion } from "framer-motion";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/section";
import { fadeUp, viewportOnce } from "@/lib/motion";
import { siteConfig } from "@/lib/site-config";

export function Testimonials() {
  return (
    <section className="bg-charcoal py-24 text-ivory sm:py-28 lg:py-36">
      <Container size="narrow">
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={viewportOnce}
          variants={fadeUp}
          className="text-center"
        >
          <Eyebrow className="text-ivory/50">Google Yorumları</Eyebrow>

          <div className="mt-6 flex items-center justify-center gap-1.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className="h-4 w-4 fill-ivory text-ivory" strokeWidth={0} />
            ))}
          </div>
          <p className="mt-3 text-sm text-ivory/60">
            {siteConfig.reviews.rating} / 5 · {siteConfig.reviews.count} değerlendirme
          </p>

          <blockquote className="mx-auto mt-10 max-w-2xl text-balance font-display text-[clamp(1.5rem,3.5vw,2.25rem)] italic leading-[1.3]">
            &ldquo;{siteConfig.reviews.featured.text}&rdquo;
          </blockquote>
          <p className="eyebrow mt-6 text-ivory/40">{siteConfig.reviews.featured.context}</p>
        </motion.div>
      </Container>
    </section>
  );
}
