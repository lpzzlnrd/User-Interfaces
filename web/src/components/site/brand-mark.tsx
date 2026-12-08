import { Sigma } from "lucide-react";
import { cn } from "@/lib/utils";

type BrandMarkProps = {
  name: string;
  tagline?: string;
  /** Permite que el nombre ocupe hasta dos líneas en lugar de cortarse. */
  wrap?: boolean;
  className?: string;
};

/** Logo del sitio: ícono de sumatoria y nombre de la materia. */
export function BrandMark({ name, tagline, wrap = false, className }: BrandMarkProps) {
  return (
    <span className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center rounded-lg bg-highlight text-highlight-foreground shadow-sm ring-1 ring-black/5"
      >
        <Sigma className="size-5" strokeWidth={2.6} />
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span
          className={cn(
            "text-[1.06rem] font-bold tracking-[-0.01em]",
            wrap ? "line-clamp-2 text-balance" : "truncate",
          )}
        >
          {name}
        </span>
        {tagline ? <span className="truncate text-xs opacity-75">{tagline}</span> : null}
      </span>
    </span>
  );
}
