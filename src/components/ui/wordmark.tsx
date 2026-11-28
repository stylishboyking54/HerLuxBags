import Link from "next/link";
import { cn } from "@/lib/utils";

interface WordmarkProps {
  variant?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  href?: string;
  className?: string;
}

const SIZE_STYLES = {
  sm: "text-xl sm:text-2xl",
  md: "text-2xl sm:text-[1.75rem]",
  lg: "text-3xl sm:text-4xl",
} as const;

/**
 * Official HerLuxBags typographic wordmark.
 * Preserves exact brand capitalization and luxury serif proportions.
 */
export function Wordmark({
  variant = "dark",
  size = "md",
  href = "/",
  className,
}: WordmarkProps) {
  const content = (
    <span
      className={cn(
        "inline-flex items-baseline font-serif font-medium tracking-[0.03em] transition-opacity duration-300",
        SIZE_STYLES[size],
        variant === "dark" ? "text-charcoal" : "text-white",
        className,
      )}
    >
      <span>HerLux</span>
      <span className="text-gold">Bags</span>
    </span>
  );

  if (!href) {
    return content;
  }

  return (
    <Link
      href={href}
      aria-label="HerLuxBags home"
      className="inline-flex items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
    >
      {content}
    </Link>
  );
}
