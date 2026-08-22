import { cn } from "@/lib/utils";
import type { ComponentPropsWithoutRef } from "react";

type SectionProps = ComponentPropsWithoutRef<"section"> & {
  tone?: "ivory" | "ink" | "paper";
};

const toneClasses: Record<NonNullable<SectionProps["tone"]>, string> = {
  ivory: "bg-ivory text-ink",
  ink: "bg-ink text-ivory",
  paper: "bg-paper text-ink",
};

/** Shared vertical rhythm for full-width homepage sections. */
export function Section({ tone = "ivory", className, ...props }: SectionProps) {
  return (
    <section
      className={cn("py-24 sm:py-28 lg:py-36", toneClasses[tone], className)}
      {...props}
    />
  );
}

export function Eyebrow({ className, ...props }: ComponentPropsWithoutRef<"span">) {
  return <span className={cn("eyebrow text-stone-600", className)} {...props} />;
}
