"use client";

import { Accordion } from "@base-ui/react/accordion";
import { ChevronDown, ChevronsDownUp, ChevronsUpDown, Clock3, NotebookText } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useActiveSection } from "@/hooks/use-active-section";
import type { Topic, Unit } from "@/lib/api/types";
import { courseStats, scrollToId, unitAnchor } from "@/lib/course";
import { cn, pluralize } from "@/lib/utils";
import { EmptyState } from "./empty-state";
import { SectionHeading } from "./section-heading";
import { UnitLabel, UnitNumeral } from "./unit-numeral";

type UnitsContentProps = {
  units: Unit[];
  /** Botones junto al título de la sección (por ejemplo, "Nueva unidad"). */
  actions?: ReactNode;
  /** Controles por unidad y por tema; requieren un componente cliente como padre. */
  renderUnitActions?: (unit: Unit) => ReactNode;
  renderTopicActions?: (topic: Topic, unit: Unit) => ReactNode;
  /** Reemplaza el estado vacío (por ejemplo, con un llamado a la acción del profesor). */
  emptyState?: ReactNode;
  className?: string;
};

/** Contenido completo: unidades plegables con sus temas e índice lateral. */
export function UnitsContent({
  units,
  actions,
  renderUnitActions,
  renderTopicActions,
  emptyState,
  className,
}: UnitsContentProps) {
  const published = units.filter((unit) => unit.isPublished);
  const stats = courseStats(units);
  const [open, setOpen] = useState<string[]>(published[0] ? [unitAnchor(published[0])] : []);
  const activeUnit = useActiveSection(units.map(unitAnchor));
  const allOpen = published.length > 0 && published.every((unit) => open.includes(unitAnchor(unit)));

  function showUnit(unit: Unit) {
    const anchor = unitAnchor(unit);
    if (unit.isPublished) {
      setOpen((current) => (current.includes(anchor) ? current : [...current, anchor]));
    }
    scrollToId(anchor);
  }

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
          title="Unidades y temas"
          description="Abre cada unidad para ver sus temas. Las unidades con candado se publicarán más adelante."
          actions={actions}
        />

        {units.length === 0 ? (
          (emptyState ?? (
            <EmptyState
              className="mt-10"
              icon={NotebookText}
              title="Aún no hay unidades"
              description="El programa de la materia se publicará muy pronto."
            />
          ))
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-[16.5rem_minmax(0,1fr)] lg:gap-10">
            <nav aria-label="Índice del curso" className="hidden lg:block">
              <div className="sticky top-[calc(var(--header-offset)+0.5rem)] rounded-2xl border bg-card p-4 shadow-xs">
                <p className="px-2 text-small font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  Índice del curso
                </p>
                <ol className="mt-3 flex flex-col gap-1">
                  {units.map((unit) => {
                    const anchor = unitAnchor(unit);
                    const isActive = activeUnit === anchor;
                    return (
                      <li key={unit.id}>
                        <a
                          href={`#${anchor}`}
                          onClick={(event) => {
                            event.preventDefault();
                            showUnit(unit);
                          }}
                          aria-current={isActive ? "location" : undefined}
                          className={cn(
                            "flex min-h-11 items-center gap-3 rounded-xl px-2 py-1.5 text-[0.95rem] transition-colors hover:bg-accent",
                            isActive && "bg-primary/10 font-semibold text-primary-text",
                            !unit.isPublished && "text-muted-foreground",
                          )}
                        >
                          <UnitNumeral number={unit.number} locked={!unit.isPublished} size="sm" />
                          <span className="line-clamp-2 min-w-0 flex-1 leading-snug">{unit.title}</span>
                          {!unit.isPublished ? (
                            <span className="sr-only">(disponible próximamente)</span>
                          ) : null}
                        </a>
                      </li>
                    );
                  })}
                </ol>
                <div className="mt-4 border-t px-2 pt-4">
                  <div className="flex items-center justify-between text-small">
                    <span className="text-muted-foreground">Publicadas</span>
                    <span className="font-semibold">
                      {stats.published} de {stats.total}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Unidades publicadas"
                    aria-valuemin={0}
                    aria-valuemax={stats.total}
                    aria-valuenow={stats.published}
                    className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className="h-full rounded-full bg-primary transition-[width]"
                      style={{ width: `${stats.total ? (stats.published / stats.total) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              </div>
            </nav>

            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-small text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    {pluralize(stats.published, "unidad disponible", "unidades disponibles")}
                  </span>{" "}
                  de {stats.total} · {pluralize(stats.topics, "tema", "temas")}
                </p>
                {published.length > 1 ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setOpen(allOpen ? [] : published.map(unitAnchor))}
                  >
                    {allOpen ? (
                      <ChevronsDownUp aria-hidden="true" />
                    ) : (
                      <ChevronsUpDown aria-hidden="true" />
                    )}
                    {allOpen ? "Contraer todo" : "Expandir todo"}
                  </Button>
                ) : null}
              </div>

              <Accordion.Root
                multiple
                value={open}
                onValueChange={(value) => setOpen(value as string[])}
                className="flex flex-col gap-3"
              >
                {units.map((unit) =>
                  unit.isPublished ? (
                    <Accordion.Item
                      key={unit.id}
                      value={unitAnchor(unit)}
                      id={unitAnchor(unit)}
                      className="group/unit scroll-mt-10 overflow-hidden rounded-2xl border bg-card shadow-xs transition-shadow data-[open]:shadow-md"
                    >
                      <Accordion.Header className="m-0 flex flex-col items-stretch sm:flex-row">
                        <Accordion.Trigger className="flex min-w-0 flex-1 cursor-pointer items-center gap-4 p-4 text-left transition-colors hover:bg-accent/50 sm:p-5">
                          <UnitNumeral number={unit.number} size="lg" />
                          <span className="min-w-0 flex-1">
                            <UnitLabel number={unit.number} className="text-muted-foreground" />
                            <span className="mt-0.5 block text-subtitle leading-snug font-bold">
                              {unit.title}
                            </span>
                            {unit.description ? (
                              <span className="mt-1 block text-small text-muted-foreground">
                                {unit.description}
                              </span>
                            ) : null}
                          </span>
                          <span className="hidden shrink-0 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary-text sm:inline-flex">
                            {pluralize(unit.topics.length, "tema", "temas")}
                          </span>
                          <ChevronDown
                            aria-hidden="true"
                            className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[open]/unit:rotate-180"
                          />
                        </Accordion.Trigger>
                        {renderUnitActions ? (
                          // En móvil las acciones pasan a una fila propia para no angostar el título.
                          <div className="flex items-center justify-end border-t border-dashed px-4 py-2 sm:border-0 sm:py-0 sm:pr-3 sm:pl-0">
                            {renderUnitActions(unit)}
                          </div>
                        ) : null}
                      </Accordion.Header>
                      <Accordion.Panel className="h-(--accordion-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0">
                        <div className="border-t px-4 pt-4 pb-5 sm:px-5">
                          {unit.topics.length > 0 ? (
                            <>
                              <p className="mb-3 text-small font-semibold text-muted-foreground">
                                Contenido programático
                              </p>
                              <ol className="flex flex-col gap-1.5">
                                {unit.topics.map((topic, index) => (
                                  <li
                                    key={topic.id}
                                    className="flex items-start gap-3 rounded-xl p-3 transition-colors hover:bg-muted/70"
                                  >
                                    <span className="mt-0.5 grid h-7 min-w-10 shrink-0 place-items-center rounded-full bg-highlight/25 px-2 text-xs font-bold text-foreground tabular-nums">
                                      {unit.number}.{index + 1}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <p className="leading-snug font-medium">{topic.title}</p>
                                      {topic.description ? (
                                        <p className="mt-1 text-small text-muted-foreground">
                                          {topic.description}
                                        </p>
                                      ) : null}
                                    </div>
                                    {renderTopicActions ? renderTopicActions(topic, unit) : null}
                                  </li>
                                ))}
                              </ol>
                            </>
                          ) : (
                            <EmptyState
                              size="sm"
                              icon={NotebookText}
                              title="Esta unidad todavía no tiene temas"
                              description="Los temas aparecerán aquí cuando el profesor los agregue."
                            />
                          )}
                        </div>
                      </Accordion.Panel>
                    </Accordion.Item>
                  ) : (
                    <article
                      key={unit.id}
                      id={unitAnchor(unit)}
                      aria-label={`Unidad ${unit.number}: disponible próximamente`}
                      className="flex scroll-mt-10 flex-wrap items-center gap-4 rounded-2xl border border-dashed border-input/70 p-4 sm:flex-nowrap sm:p-5"
                    >
                      <UnitNumeral number={unit.number} locked size="lg" />
                      <div className="min-w-0 flex-1">
                        <UnitLabel number={unit.number} className="text-muted-foreground" />
                        <p className="mt-0.5 text-lead leading-snug font-semibold text-muted-foreground">
                          {unit.title}
                        </p>
                        <p className="mt-1 inline-flex items-center gap-1.5 text-small text-muted-foreground">
                          <Clock3 aria-hidden="true" className="size-4" />
                          Disponible próximamente
                        </p>
                      </div>
                      {renderUnitActions ? (
                        <div className="-mb-1 flex w-full justify-end sm:mb-0 sm:w-auto">{renderUnitActions(unit)}</div>
                      ) : null}
                    </article>
                  ),
                )}
              </Accordion.Root>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
