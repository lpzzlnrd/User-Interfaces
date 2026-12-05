import { PencilRuler } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type ProfessorModeBarProps = {
  /** Línea de ayuda junto a "Modo profesor". */
  hint?: ReactNode;
  /** Resalta la franja mientras el modo edición está activo. */
  active?: boolean;
  /** Controles del modo edición. */
  children?: ReactNode;
};

/** Franja "Modo profesor" debajo del header. */
export function ProfessorModeBar({
  hint = "Así ven la página tus estudiantes.",
  active = false,
  children,
}: ProfessorModeBarProps) {
  return (
    <div
      className={cn(
        "glass mt-2 flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 transition-shadow sm:px-4",
        active && "shadow-[0_0_0_2px_#2563eb,0_12px_32px_-14px_rgb(0_0_0/0.28)]",
      )}
    >
      <span
        aria-hidden="true"
        className="hidden size-8 shrink-0 place-items-center rounded-lg bg-highlight text-highlight-foreground sm:grid"
      >
        <PencilRuler className="size-4.5" />
      </span>
      <p className="min-w-0 flex-1 text-small leading-snug">
        <strong className="font-semibold">Modo profesor</strong>
        <span className="block text-muted-foreground md:inline">
          <span aria-hidden="true" className="hidden md:inline">
            {" "}
            ·{" "}
          </span>
          {hint}
        </span>
      </p>
      {children}
    </div>
  );
}
