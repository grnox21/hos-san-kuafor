/**
 * Motion system — San Coiffure
 *
 * A small, deliberate vocabulary of durations and easings, reused everywhere
 * instead of inventing a new animation per component. "Luxury is controlled
 * motion, not more motion."
 */

export const EASE_EDITORIAL = [0.16, 1, 0.3, 1] as const; // confident, decelerating — reveals
export const EASE_STANDARD = [0.65, 0, 0.35, 1] as const; // symmetric — UI state changes
export const EASE_OUT = [0.22, 1, 0.36, 1] as const; // quick UI feedback

export const DURATION = {
  fast: 0.2,
  standard: 0.5,
  cinematic: 1.2,
} as const;

/** Fade + rise reveal used for editorial content entering the viewport. */
export const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.cinematic, ease: EASE_EDITORIAL },
  },
};

/** Slower, larger-distance variant for hero-scale typography. */
export const revealLine = {
  hidden: { opacity: 0, y: 48 },
  show: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 1.1, ease: EASE_EDITORIAL, delay },
  }),
};

/** Simple opacity fade for images / backgrounds. */
export const fadeIn = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: DURATION.cinematic, ease: EASE_EDITORIAL } },
};

/** Stagger container for groups of children using fadeUp. */
export function staggerContainer(stagger = 0.12, delayChildren = 0) {
  return {
    hidden: {},
    show: {
      transition: { staggerChildren: stagger, delayChildren },
    },
  };
}

export const viewportOnce = { once: true, margin: "-10% 0px -10% 0px" } as const;
