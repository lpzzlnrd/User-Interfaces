import { PencilRuler } from "lucide-react";
import type { ReactNode } from "react";

type ProfessorModeBarProps = {
  /** Controles del modo edición (fase 3). */
  children?: ReactNode;
};

/** Franja "Modo profesor" debajo del header. Por ahora solo informa. */
export function ProfessorModeBar({ children }: ProfessorModeBarProps) {
  return (
    <div className="glass mt-2 flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 sm:px-4">
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-lg bg-highlight text-highlight-foreground"
      >
        <PencilRuler className="size-4.5" />
      </span>
      <p className="min-w-0 flex-1 text-small leading-snug">
        <strong className="font-semibold">Modo profesor</strong>
        <span className="hidden text-muted-foreground md:inline">
          {" "}
          · Así ven la página tus estudiantes. Aquí estarán las herramientas de edición.
        </span>
      </p>
      {children}
    </div>
  );
}
