"use client";

import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  ListTree,
  Lock,
  NotebookText,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import type { Topic, Unit } from "@/lib/api/types";
import { courseStats } from "@/lib/course";
import { cn, pluralize, toRoman } from "@/lib/utils";
import { EditorBody, EditorSheet } from "./editor-sheet";

export type ContentActions = {
  onAddUnit: () => void;
  onEditUnit: (unit: Unit) => void;
  onDeleteUnit: (unit: Unit) => void;
  onTogglePublish: (unit: Unit, published: boolean) => void;
  /** Devuelve true si el orden se guardó. */
  onMoveUnit: (unit: Unit, delta: -1 | 1) => Promise<boolean>;
  onAddTopic: (unit: Unit) => void;
  onEditTopic: (topic: Topic, unit: Unit) => void;
  onDeleteTopic: (topic: Topic, unit: Unit) => void;
};

type ContentEditorProps = ContentActions & {
  open: boolean;
  units: Unit[];
  moving: boolean;
  onClose: () => void;
  /** Diálogos que se abren desde el panel (unidad, tema, eliminar). */
  children?: ReactNode;
};

export function ContentEditor({ open, onClose, children, ...props }: ContentEditorProps) {
  return (
    <EditorSheet
      open={open}
      onClose={onClose}
      icon={ListTree}
      title="Editar contenido"
      description="Unidades y temas de la materia. Cada cambio se guarda al instante."
      size="lg"
    >
      <ContentEditorBody {...props} />
      {children}
    </EditorSheet>
  );
}

function ContentEditorBody({
  units,
  moving,
  onAddUnit,
  onEditUnit,
  onDeleteUnit,
  onTogglePublish,
  onMoveUnit,
  onAddTopic,
  onEditTopic,
  onDeleteTopic,
}: Omit<ContentEditorProps, "open" | "onClose" | "children">) {
  const [expanded, setExpanded] = useState<number[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const stats = courseStats(units);
  const totalTopics = units.reduce((sum, unit) => sum + unit.topics.length, 0);
  const allExpanded = units.length > 0 && units.every((unit) => expanded.includes(unit.id));

  const toggle = (unit: Unit) =>
    setExpanded((current) =>
      current.includes(unit.id) ? current.filter((id) => id !== unit.id) : [...current, unit.id],
    );

  const move = async (unit: Unit, delta: -1 | 1) => {
    const from = units.findIndex((item) => item.id === unit.id);
    const to = from + delta;
    const button = delta === -1 ? "up" : "down";
    const edge = to === 0 || to === units.length - 1;
    // El foco sigue a la unidad movida; si llegó a un extremo, pasa a la otra flecha.
    requestAnimationFrame(() =>
      document
        .getElementById(`unit-${unit.id}-${edge ? (button === "up" ? "down" : "up") : button}`)
        ?.focus(),
    );
    if (await onMoveUnit(unit, delta)) {
      setAnnouncement(`«${unit.title}» ahora es la Unidad ${toRoman(to + 1)}.`);
    }
  };

  return (
    <EditorBody className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{pluralize(units.length, "unidad", "unidades")}</span>
          {" · "}
          {pluralize(stats.published, "publicada", "publicadas")} · {pluralize(totalTopics, "tema", "temas")}
        </p>
        <div className="flex flex-wrap gap-2">
          {units.length > 1 ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setExpanded(allExpanded ? [] : units.map((unit) => unit.id))}
            >
              {allExpanded ? <ChevronsDownUp aria-hidden="true" /> : <ChevronsUpDown aria-hidden="true" />}
              {allExpanded ? "Ocultar temas" : "Ver todos los temas"}
            </Button>
          ) : null}
          <Button size="sm" onClick={onAddUnit}>
            <Plus aria-hidden="true" />
            Agregar unidad
          </Button>
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {units.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-[#C4C9D2] bg-[#F9FAFB] p-5">
          <span aria-hidden="true" className="grid size-11 place-items-center rounded-xl bg-white text-[#4B5563] ring-1 ring-black/10">
            <NotebookText className="size-5" />
          </span>
          <div>
            <p className="font-semibold">Aún no hay unidades</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Organiza la materia en unidades y agrega los temas de cada una.
            </p>
          </div>
          <Button onClick={onAddUnit}>
            <Plus aria-hidden="true" />
            Agrega la primera unidad
          </Button>
        </div>
      ) : (
        <ol className="flex flex-col gap-3" aria-busy={moving || undefined}>
          {units.map((unit, index) => {
            const isOpen = expanded.includes(unit.id);
            const panelId = `unit-${unit.id}-topics`;
            const roman = toRoman(unit.number);
            return (
              <li key={unit.id} className="rounded-2xl border bg-white shadow-xs">
                <div className="flex gap-3 p-3.5">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "relative grid size-11 shrink-0 place-items-center rounded-xl text-base font-bold",
                      unit.isPublished
                        ? "bg-[#374151] text-white"
                        : "border border-dashed border-[#9CA3AF] bg-[#F3F4F6] text-[#4B5563]",
                    )}
                  >
                    {roman}
                    {!unit.isPublished ? (
                      <span className="absolute -right-1.5 -bottom-1.5 grid size-5 place-items-center rounded-full border bg-white text-[#4B5563]">
                        <Lock className="size-3" />
                      </span>
                    ) : null}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                      Unidad {roman} · {pluralize(unit.topics.length, "tema", "temas")}
                    </p>
                    <h3 className="mt-0.5 leading-snug font-semibold">{unit.title}</h3>
                    {unit.description ? (
                      <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{unit.description}</p>
                    ) : null}
                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <label className="inline-flex min-h-8 cursor-pointer items-center gap-2 text-sm font-semibold">
                        <Switch
                          checked={unit.isPublished}
                          onCheckedChange={(checked) => onTogglePublish(unit, checked)}
                          aria-label={`Unidad ${roman} publicada`}
                        />
                        Publicada
                      </label>
                      {!unit.isPublished ? (
                        <span className="text-xs text-muted-foreground">Tus estudiantes la ven con candado.</span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 border-t px-2.5 py-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggle(unit)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                  >
                    <ChevronRight
                      aria-hidden="true"
                      className={cn("transition-transform duration-200", isOpen && "rotate-90")}
                    />
                    {isOpen ? "Ocultar temas" : "Ver temas"}
                    <span className="sr-only"> de la Unidad {roman}</span>
                  </Button>
                  <div className="ml-auto flex items-center gap-1">
                    <Button
                      id={`unit-${unit.id}-up`}
                      variant="outline"
                      size="icon-sm"
                      onClick={() => void move(unit, -1)}
                      disabled={index === 0 || moving}
                      focusableWhenDisabled
                      aria-label={`Subir la Unidad ${roman}`}
                      title="Subir"
                    >
                      <ArrowUp aria-hidden="true" />
                    </Button>
                    <Button
                      id={`unit-${unit.id}-down`}
                      variant="outline"
                      size="icon-sm"
                      onClick={() => void move(unit, 1)}
                      disabled={index === units.length - 1 || moving}
                      focusableWhenDisabled
                      aria-label={`Bajar la Unidad ${roman}`}
                      title="Bajar"
                    >
                      <ArrowDown aria-hidden="true" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => onEditUnit(unit)} className="@max-sm/panel:px-2.5">
                      <Pencil aria-hidden="true" />
                      <span className="@max-sm/panel:sr-only">Editar</span>
                      <span className="sr-only"> la Unidad {roman}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDeleteUnit(unit)}
                      aria-label={`Eliminar la Unidad ${roman}`}
                      title="Eliminar unidad"
                      className="text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {isOpen ? (
                  <div id={panelId} className="rounded-b-2xl border-t bg-[#F9FAFB] px-3 py-3">
                    {unit.topics.length > 0 ? (
                      <ol className="flex flex-col gap-1.5" aria-label={`Temas de la Unidad ${roman}`}>
                        {unit.topics.map((topic, topicIndex) => {
                          const label = `${unit.number}.${topicIndex + 1}`;
                          return (
                            <li key={topic.id} className="flex items-start gap-2.5 rounded-xl border bg-white py-2 pr-1.5 pl-2.5">
                              <span className="mt-0.5 grid h-6 min-w-9 shrink-0 place-items-center rounded-full bg-[#E5E7EB] px-1.5 text-xs font-bold tabular-nums">
                                {label}
                              </span>
                              <div className="min-w-0 flex-1 py-0.5">
                                <p className="text-sm leading-snug font-medium">{topic.title}</p>
                                {topic.description ? (
                                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{topic.description}</p>
                                ) : null}
                              </div>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => onEditTopic(topic, unit)}
                                aria-label={`Editar el tema ${label}`}
                                title="Editar tema"
                              >
                                <Pencil aria-hidden="true" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => onDeleteTopic(topic, unit)}
                                aria-label={`Eliminar el tema ${label}`}
                                title="Eliminar tema"
                                className="text-destructive hover:bg-destructive/10"
                              >
                                <Trash2 aria-hidden="true" />
                              </Button>
                            </li>
                          );
                        })}
                      </ol>
                    ) : (
                      <p className="text-sm text-muted-foreground">Esta unidad todavía no tiene temas.</p>
                    )}
                    <Button variant="outline" size="sm" className="mt-3 bg-white" onClick={() => onAddTopic(unit)}>
                      <Plus aria-hidden="true" />
                      {unit.topics.length > 0 ? "Agregar tema" : "Agrega el primer tema"}
                      <span className="sr-only"> a la Unidad {roman}</span>
                    </Button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      )}
    </EditorBody>
  );
}
