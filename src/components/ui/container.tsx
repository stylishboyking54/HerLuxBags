import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ContainerProps {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "header" | "footer";
}

/**
 * Standard horizontal rhythm container across all storefront sections.
 */
export function Container({
  children,
  className,
  as: Component = "div",
}: ContainerProps) {
  return (
    <Component
      className={cn("mx-auto w-full max-w-[1160px] px-4 sm:px-6 lg:px-8", className)}
    >
      {children}
    </Component>
  );
}
