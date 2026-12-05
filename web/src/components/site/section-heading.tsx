import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  id?: string;
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  /** Botones a la derecha del título (por ejemplo, los de edición del profesor). */
  actions?: ReactNode;
  className?: string;
};

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  actions,
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="max-w-2xl">
        {eyebrow ? (
          <p className="mb-3 flex items-center gap-2.5 text-small font-semibold tracking-[0.14em] text-secondary-text uppercase">
            <span aria-hidden="true" className="h-0.5 w-7 rounded-full bg-highlight" />
            {eyebrow}
          </p>
        ) : null}
        <h2 id={id} className="text-section font-bold text-foreground">
          {title}
        </h2>
        {description ? (
          <p className="mt-3 text-lead text-balance text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
