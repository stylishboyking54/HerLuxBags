import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "gold" | "outline" | "outlineLight" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

const BASE_STYLES =
  "inline-flex items-center justify-center gap-2.5 rounded-full font-sans text-xs font-medium tracking-[0.14em] uppercase transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:pointer-events-none disabled:opacity-50";

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    "bg-charcoal text-cream hover:bg-charcoal-soft shadow-sm hover:shadow-md",
  gold:
    "bg-gold text-white hover:bg-gold-dark shadow-sm",
  outline:
    "border border-charcoal/25 bg-transparent text-charcoal hover:border-charcoal hover:bg-charcoal hover:text-cream",
  outlineLight:
    "border border-white/35 bg-transparent text-white hover:border-white hover:bg-white hover:text-charcoal",
  ghost:
    "bg-transparent text-charcoal hover:text-gold px-0",
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: "min-h-[40px] px-5 py-2.5 text-[11px]",
  md: "min-h-[44px] px-7 py-3",
  lg: "min-h-[50px] px-8 py-3.5",
};

interface SharedStyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}

export type ButtonProps = SharedStyleProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">;

/**
 * Reusable interactive button following the HerLuxBags pill luxury system.
 */
export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(BASE_STYLES, VARIANT_STYLES[variant], SIZE_STYLES[size], className)}
      {...props}
    >
      {children}
    </button>
  );
}

export type ButtonLinkProps = SharedStyleProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "children"> & {
    href: string;
  };

/**
 * Reusable anchor/Next Link styled identically to Button.
 */
export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ButtonLinkProps) {
  const isExternal = href.startsWith("http");

  if (isExternal) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(BASE_STYLES, VARIANT_STYLES[variant], SIZE_STYLES[size], className)}
        {...props}
      >
        {children}
      </a>
    );
  }

  return (
    <Link
      href={href}
      className={cn(BASE_STYLES, VARIANT_STYLES[variant], SIZE_STYLES[size], className)}
      {...props}
    >
      {children}
    </Link>
  );
}
