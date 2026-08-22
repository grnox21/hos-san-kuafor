import { cn } from "@/lib/utils";
import type { ComponentPropsWithoutRef } from "react";

export function Label({ className, ...props }: ComponentPropsWithoutRef<"label">) {
  return (
    <label
      className={cn("mb-2 block text-[13px] font-medium text-ink", className)}
      {...props}
    />
  );
}

type InputProps = ComponentPropsWithoutRef<"input"> & { invalid?: boolean };

export function Input({ className, invalid, ...props }: InputProps) {
  return (
    <input
      className={cn(
        "h-12 w-full rounded-[2px] border bg-paper px-4 text-[15px] text-ink placeholder:text-stone-400",
        "transition-colors duration-300 focus:outline-none focus:ring-1",
        invalid
          ? "border-red-400 focus:border-red-500 focus:ring-red-500"
          : "border-hairline-strong focus:border-ink focus:ring-ink",
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

type TextareaProps = ComponentPropsWithoutRef<"textarea"> & { invalid?: boolean };

export function Textarea({ className, invalid, ...props }: TextareaProps) {
  return (
    <textarea
      className={cn(
        "w-full rounded-[2px] border bg-paper px-4 py-3 text-[15px] text-ink placeholder:text-stone-400",
        "transition-colors duration-300 focus:outline-none focus:ring-1",
        invalid
          ? "border-red-400 focus:border-red-500 focus:ring-red-500"
          : "border-hairline-strong focus:border-ink focus:ring-ink",
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function FieldError({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="mt-1.5 text-xs text-red-600">
      {children}
    </p>
  );
}
