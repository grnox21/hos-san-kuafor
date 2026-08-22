"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";
import { EASE_EDITORIAL } from "@/lib/motion";

const NAV_LINKS = [
  { href: "/#hizmetler", label: "Hizmetler" },
  { href: "/#hikaye", label: "Hakkımızda" },
  { href: "/galeri", label: "Galeri" },
  { href: "/#ekip", label: "Ekibimiz" },
  { href: "/#konum", label: "Konum" },
];

export function SiteHeader() {
  const [scrolledPastHero, setScrolledPastHero] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const ticking = useRef(false);

  const isHome = pathname === "/";
  // Non-home pages have no transparent hero behind the header, so they're
  // always solid; the home page only turns solid once scrolled past it.
  const solid = !isHome || scrolledPastHero;

  useEffect(() => {
    if (!isHome) return;
    const onScroll = () => {
      if (ticking.current) return;
      ticking.current = true;
      requestAnimationFrame(() => {
        setScrolledPastHero(window.scrollY > window.innerHeight * 0.72);
        ticking.current = false;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-colors duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]",
        solid || open ? "bg-ivory/95 backdrop-blur-md text-ink shadow-[0_1px_0_0_var(--color-hairline)]" : "bg-transparent text-ivory",
      )}
    >
      <Container className="flex h-20 items-center justify-between lg:h-24">
        <Link href="/" className="z-10" aria-label="San Coiffure — Anasayfa">
          <Logo tone={solid || open ? "ink" : "ivory"} className="text-[0.85rem] lg:text-[0.95rem]" />
        </Link>

        <nav className="hidden items-center gap-10 lg:flex" aria-label="Ana menü">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="link-underline eyebrow text-[11px]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:block">
          <Button
            href="/randevu"
            size="sm"
            variant={solid ? "solid" : "outline-light"}
          >
            Randevu Al
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="relative z-10 flex h-11 w-11 items-center justify-center lg:hidden"
          aria-label={open ? "Menüyü kapat" : "Menüyü aç"}
          aria-expanded={open}
        >
          <AnimatePresence mode="wait" initial={false}>
            {open ? (
              <motion.span key="close" initial={{ rotate: -45, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 45, opacity: 0 }} transition={{ duration: 0.3 }}>
                <X className="h-6 w-6" strokeWidth={1.25} />
              </motion.span>
            ) : (
              <motion.span key="menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
                <Menu className="h-6 w-6" strokeWidth={1.25} />
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </Container>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="fixed inset-0 top-0 z-0 flex flex-col justify-center bg-ivory lg:hidden"
          >
            <Container className="flex flex-col gap-8">
              {NAV_LINKS.map((link, i) => (
                <motion.div
                  key={link.href}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, ease: EASE_EDITORIAL, delay: 0.08 * i }}
                >
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="font-display text-4xl"
                  >
                    {link.label}
                  </Link>
                </motion.div>
              ))}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: EASE_EDITORIAL, delay: 0.08 * NAV_LINKS.length }}
                className="pt-4"
              >
                <Button href="/randevu" onClick={() => setOpen(false)}>
                  Randevu Al
                </Button>
              </motion.div>
            </Container>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
