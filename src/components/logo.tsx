import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  tone?: "ink" | "ivory";
  mark?: boolean;
};

/**
 * Wordmark, set in the site's own display serif rather than reproducing the
 * source Instagram badge — a black-on-white typographic lockup, per brief
 * (writing kept, white ground, no black plate).
 */
export function Logo({ className, tone = "ink", mark = false }: LogoProps) {
  const color = tone === "ink" ? "text-ink" : "text-ivory";
  return (
    <span className={cn("inline-flex flex-col leading-none select-none", color, className)}>
      <span className="font-display text-[1.35em] tracking-[0.02em]">San</span>
      <span className="eyebrow mt-1 text-[0.32em] opacity-70">Coiffure · Bahçeşehir</span>
      {mark && (
        <span
          aria-hidden
          className="mt-2 h-px w-8 bg-current opacity-40"
        />
      )}
    </span>
  );
}

/** Compact circular stamp for favicons / social plates — white ground, thin ink ring. */
export function LogoStamp({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" className={cn("h-full w-full", className)} role="img" aria-label="San Coiffure">
      <circle cx="48" cy="48" r="46" fill="#ffffff" stroke="#0b0b0a" strokeWidth="1" />
      <text
        x="48"
        y="42"
        textAnchor="middle"
        fontFamily="var(--font-display), serif"
        fontSize="22"
        fill="#0b0b0a"
        letterSpacing="1"
      >
        SAN
      </text>
      <text
        x="48"
        y="58"
        textAnchor="middle"
        fontFamily="var(--font-sans), sans-serif"
        fontSize="6.5"
        fontWeight={600}
        letterSpacing="2.5"
        fill="#0b0b0a"
      >
        COIFFURE
      </text>
      <text
        x="48"
        y="70"
        textAnchor="middle"
        fontFamily="var(--font-sans), sans-serif"
        fontSize="5"
        fontWeight={500}
        letterSpacing="1.5"
        fill="#6f6b64"
      >
        BAHÇEŞEHİR
      </text>
    </svg>
  );
}
