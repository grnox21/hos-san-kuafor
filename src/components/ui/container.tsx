import { cn } from "@/lib/utils";
import type { ComponentPropsWithoutRef, ElementType } from "react";

type ContainerProps<T extends ElementType> = {
  as?: T;
  size?: "default" | "narrow" | "full";
} & Omit<ComponentPropsWithoutRef<T>, "as">;

/**
 * The site's single horizontal-rhythm primitive. Every section should sit
 * inside one of these instead of hand-rolling padding, so the left/right
 * edges of the page stay perfectly aligned end to end.
 */
export function Container<T extends ElementType = "div">({
  as,
  size = "default",
  className,
  ...props
}: ContainerProps<T>) {
  const Component = as || "div";
  return (
    <Component
      className={cn(
        "mx-auto w-full px-5 sm:px-8 lg:px-12",
        size === "default" && "max-w-[1440px]",
        size === "narrow" && "max-w-[860px]",
        size === "full" && "max-w-none",
        className,
      )}
      {...props}
    />
  );
}
