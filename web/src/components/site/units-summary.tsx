import { ListChecks, Lock, NotebookText } from "lucide-react";
import type { ReactNode } from "react";
import type { Unit } from "@/lib/api/types";
import { courseStats } from "@/lib/course";
import { cn, pluralize } from "@/lib/utils";
import { EmptyState } from "./empty-state";
import { SectionHeading } from "./section-heading";
import { UnitLabel, UnitNumeral } from "./unit-numeral";

type UnitsSummaryProps = {
  units: Unit[];
  /** Contenido después de la grilla (por ejemplo, la invitación a iniciar sesión). */
  footer?: ReactNode;
  actions?: ReactNode;
  className?: string;
};

/** Resumen público: título y estado de cada unidad, sin los temas. */
export function UnitsSummary({ units, footer, actions, className }: UnitsSummaryProps) {
  const stats = courseStats(units);

  return (
    <section
      id="contenido"
      aria-labelledby="contenido-titulo"
      data-zone="contenido"
      className={cn("py-20 sm:py-24", className)}
    >
      <div className="wrap">
        <SectionHeading
          id="contenido-titulo"
          eyebrow="Contenido del curso"
          title="Unidades"
          description={
            stats.total > 0
              ? `El programa se publica por unidades durante el semestre. Hay ${stats.published} de ${stats.total} disponibles.`
              : undefined
          }
          actions={actions}
        />

        {units.length === 0 ? (
          <EmptyState
            className="mt-10"
            icon={NotebookText}
            title="Aún no hay unidades"
            description="El programa de la materia se publicará muy pronto."
          />
        ) : (
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {units.map((unit) => (
              <li key={unit.id}>
                <article
                  className={cn(
                    "flex h-full gap-4 rounded-2xl border p-5",
                    unit.isPublished
                      ? "bg-card shadow-xs"
                      : "border-dashed border-input/70 bg-transparent",
                  )}
                >
                  <UnitNumeral number={unit.number} locked={!unit.isPublished} />
                  <div className="min-w-0 flex-1">
                    <UnitLabel number={unit.number} className="text-muted-foreground" />
                    <h3
                      className={cn(
                        "mt-1 text-lead leading-snug font-bold",
                        !unit.isPublished && "text-muted-foreground",
                      )}
                    >
                      {unit.title}
                    </h3>
                    {unit.isPublished && unit.description ? (
                      <p className="mt-1.5 text-small text-muted-foreground">{unit.description}</p>
                    ) : null}
                    <p
                      className={cn(
                        "mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                        unit.isPublished
                          ? "bg-primary/10 text-primary-text"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {unit.isPublished ? (
                        <>
                          <ListChecks aria-hidden="true" className="size-3.5" />
                          {pluralize(unit.topics.length, "tema", "temas")}
                        </>
                      ) : (
                        <>
                          <Lock aria-hidden="true" className="size-3.5" />
                          Disponible próximamente
                        </>
                      )}
                    </p>
                  </div>
                </article>
              </li>
            ))}
          </ol>
        )}

        {footer ? <div className="mt-10">{footer}</div> : null}
      </div>
    </section>
  );
}
