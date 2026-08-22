import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ComponentPropsWithoutRef } from "react";

const buttonVariants = cva(
  [
    "group relative inline-flex items-center justify-center gap-3",
    "font-sans text-[13px] font-semibold uppercase tracking-[0.14em]",
    "rounded-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
    "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40",
  ],
  {
    variants: {
      variant: {
        solid: "bg-ink text-ivory hover:bg-charcoal",
        outline: "border border-ink text-ink hover:bg-ink hover:text-ivory",
        "outline-light": "border border-ivory/60 text-ivory hover:bg-ivory hover:text-ink",
        ghost: "text-ink hover:opacity-60",
      },
      size: {
        default: "h-13 px-7 py-4",
        sm: "h-11 px-5 py-3 text-[12px]",
        lg: "h-15 px-9 py-5",
      },
    },
    defaultVariants: { variant: "solid", size: "default" },
  },
);

type ButtonBaseProps = VariantProps<typeof buttonVariants> & {
  className?: string;
  icon?: boolean;
};

type ButtonAsButton = ButtonBaseProps &
  Omit<ComponentPropsWithoutRef<"button">, "className"> & { href?: undefined };

type ButtonAsLink = ButtonBaseProps &
  Omit<ComponentPropsWithoutRef<typeof Link>, "className"> & { href: string };

export function Button({
  className,
  variant,
  size,
  icon = true,
  children,
  ...props
}: ButtonAsButton | ButtonAsLink) {
  const content = (
    <>
      <span>{children}</span>
      {icon && (
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-current/10 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
        </span>
      )}
    </>
  );

  if ("href" in props && props.href) {
    const { href, ...rest } = props;
    return (
      <Link href={href} className={cn(buttonVariants({ variant, size }), className)} {...rest}>
        {content}
      </Link>
    );
  }

  return (
    <button className={cn(buttonVariants({ variant, size }), className)} {...(props as ComponentPropsWithoutRef<"button">)}>
      {content}
    </button>
  );
}
