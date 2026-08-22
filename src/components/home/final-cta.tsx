"use client";

import { motion } from "framer-motion";
import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import { fadeUp, viewportOnce } from "@/lib/motion";

export function FinalCta() {
  return (
    <section className="bg-ink py-28 text-ivory sm:py-36">
      <Container size="narrow" className="text-center">
        <motion.div initial="hidden" whileInView="show" viewport={viewportOnce} variants={fadeUp}>
          <p className="text-balance font-display text-[clamp(2.25rem,6vw,4rem)] italic leading-[1.05]">
            Sıradaki randevunuz, size en yakışan hâliniz olsun.
          </p>
          <div className="mt-10">
            <Button href="/randevu" variant="outline-light" size="lg">
              Randevu Al
            </Button>
          </div>
        </motion.div>
      </Container>
    </section>
  );
}
