import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  action?: ReactNode;
  className?: string;
  headingId?: string;
}

/**
 * Editorial section heading matching the @components/SectionHeading.jsx reference.
 */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  action,
  className,
  headingId,
}: SectionHeadingProps) {
  const isCentered = align === "center";

  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        isCentered ? "items-center text-center" : "items-start",
        className,
      )}
    >
      <span className="font-sans text-[11px] tracking-[0.28em] uppercase text-accent">
        {eyebrow}
      </span>

      <div
        className={cn(
          "flex w-full gap-4",
          isCentered
            ? "flex-col items-center"
            : "flex-col sm:flex-row sm:items-end sm:justify-between",
        )}
      >
        <div className="space-y-1.5">
          <h2
            id={headingId}
            className="font-serif text-2xl sm:text-3xl leading-[1.15] text-foreground max-w-[520px]"
          >
            {title}
          </h2>
          {description ? (
            <p className="font-sans text-sm leading-relaxed text-muted-foreground max-w-[520px]">
              {description}
            </p>
          ) : null}
        </div>

        {action && !isCentered ? (
          <div className="shrink-0">{action}</div>
        ) : null}
      </div>
    </div>
  );
}
