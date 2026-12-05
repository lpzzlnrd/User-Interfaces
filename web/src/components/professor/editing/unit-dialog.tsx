"use client";

import { Eye, EyeOff, Loader2, Plus, Save } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { notify } from "@/components/professor/appearance/notify";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { ApiError, unitsApi } from "@/lib/api/client";
import type { Unit, UnitUpdate } from "@/lib/api/types";
import { LIMITS, asSentence, validateUnit, type UnitFields } from "@/lib/content-validation";
import { hasErrors, type FieldErrors } from "@/lib/validation";
import { toRoman } from "@/lib/utils";
import { Field } from "./field";

export type UnitDialogState = { mode: "create" } | { mode: "edit"; unit: Unit } | null;

type UnitDialogProps = {
  state: UnitDialogState;
  /** Número que tendrá una unidad nueva. */
  nextNumber: number;
  onClose: () => void;
  onSaved: (unit: Unit, mode: "create" | "edit") => void;
  onMissing: () => void;
};

/** Crear o editar una unidad: título, descripción y si está publicada. */
export function UnitDialog({ state, nextNumber, onClose, onSaved, onMissing }: UnitDialogProps) {
  const [shown, setShown] = useState(state);
  if (state && state !== shown) setShown(state);

  return (
    <Dialog
      open={state !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="appearance-chrome max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-lg">
        {shown ? (
          <UnitForm
            key={shown.mode === "edit" ? shown.unit.id : "new"}
            state={shown}
            nextNumber={nextNumber}
            onClose={onClose}
            onSaved={onSaved}
            onMissing={onMissing}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function UnitForm({
  state,
  nextNumber,
  onClose,
  onSaved,
  onMissing,
}: {
  state: NonNullable<UnitDialogState>;
  nextNumber: number;
  onClose: () => void;
  onSaved: (unit: Unit, mode: "create" | "edit") => void;
  onMissing: () => void;
}) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const unit = state.mode === "edit" ? state.unit : null;
  const number = unit?.number ?? nextNumber;
  const [fields, setFields] = useState<UnitFields>({
    title: unit?.title ?? "",
    description: unit?.description ?? "",
  });
  const [published, setPublished] = useState(unit?.isPublished ?? false);
  const [touched, setTouched] = useState<Partial<Record<keyof UnitFields, boolean>>>({});
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors<keyof UnitFields>>({});
  const [saving, setSaving] = useState(false);
  const errors = validateUnit(fields);

  const props = (key: keyof UnitFields) => ({
    id: `${id}-${key}`,
    value: fields[key],
    onChange: (value: string) => {
      setFields((current) => ({ ...current, [key]: value }));
      setServerErrors((current) => ({ ...current, [key]: undefined }));
    },
    onBlur: () => setTouched((current) => ({ ...current, [key]: true })),
    error: (attempted || touched[key] ? errors[key] : undefined) ?? serverErrors[key],
  });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setAttempted(true);
    if (hasErrors(errors)) {
      notify.warning("Revisa la unidad", { description: "Hay campos marcados en rojo." });
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    const title = fields.title.trim();
    const description = fields.description.trim();

    setSaving(true);
    try {
      if (!unit) {
        const created = await unitsApi.create({ title, description, isPublished: published });
        notify.success(`Unidad ${toRoman(created.number)} creada`, {
          description: published
            ? "Ya la ven tus estudiantes. Agrégale temas desde sus acciones."
            : "Está oculta para tus estudiantes: agrégale temas y publícala cuando esté lista.",
        });
        onSaved(created, "create");
      } else {
        const changes: UnitUpdate = {};
        if (title !== unit.title) changes.title = title;
        if (description !== (unit.description ?? "")) changes.description = description;
        if (published !== unit.isPublished) changes.isPublished = published;
        if (Object.keys(changes).length === 0) {
          notify.info("No hiciste cambios", { description: `La Unidad ${toRoman(unit.number)} sigue igual.` });
          onClose();
          return;
        }
        const updated = await unitsApi.update(unit.id, changes);
        notify.success(`Unidad ${toRoman(updated.number)} guardada`, {
          description:
            changes.isPublished === undefined
              ? "Tus estudiantes ya ven los cambios."
              : changes.isPublished
                ? "Ahora está publicada: tus estudiantes ven sus temas."
                : "Ahora está oculta: tus estudiantes la ven con candado.",
        });
        onSaved(updated, "edit");
      }
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.fields) {
        const mapped: FieldErrors<keyof UnitFields> = {};
        if (error.fields.title) mapped.title = asSentence(error.fields.title);
        if (error.fields.description) mapped.description = asSentence(error.fields.description);
        setServerErrors(mapped);
      }
      notify.error(unit ? "No se pudo guardar la unidad" : "No se pudo crear la unidad", error);
      if (unit && error instanceof ApiError && error.status === 404) {
        onMissing();
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex flex-col">
      <DialogHeader className="gap-1 px-4 pt-4 pb-3 sm:px-5 sm:pt-5">
        <DialogTitle className="text-lg font-semibold">
          {unit ? `Editar Unidad ${toRoman(number)}` : "Nueva unidad"}
        </DialogTitle>
        <DialogDescription>
          {unit
            ? "Cambia el título, la descripción o si tus estudiantes pueden verla."
            : `Se agrega al final del contenido como Unidad ${toRoman(number)}. Luego podrás agregarle temas.`}
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-4 px-4 pb-5 sm:px-5">
        <Field {...props("title")} label="Título" max={LIMITS.unitTitle} placeholder="Por ejemplo, Teoría de colas" />
        <Field
          {...props("description")}
          label="Descripción"
          optional
          multiline
          rows={3}
          max={LIMITS.unitDescription}
          help="Una o dos frases sobre qué se estudia y en qué semanas."
        />

        <div className="rounded-xl border bg-white px-3.5 py-3">
          <label className="flex cursor-pointer items-center justify-between gap-4">
            <span className="flex items-center gap-2.5 text-sm font-semibold">
              {published ? (
                <Eye aria-hidden="true" className="size-4.5 text-[#15803D]" />
              ) : (
                <EyeOff aria-hidden="true" className="size-4.5 text-muted-foreground" />
              )}
              Publicada
            </span>
            <Switch
              checked={published}
              onCheckedChange={setPublished}
              aria-describedby={`${id}-published-help`}
            />
          </label>
          <p id={`${id}-published-help`} className="mt-1 text-xs leading-snug text-muted-foreground">
            {published
              ? "Tus estudiantes ven la unidad y todos sus temas."
              : "Tus estudiantes la ven con candado, como «Disponible próximamente»."}
          </p>
        </div>
      </div>

      <DialogFooter className="sticky bottom-0 mx-0 mb-0 bg-[#F9FAFB]">
        <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
        <Button type="submit" disabled={saving} focusableWhenDisabled aria-busy={saving || undefined}>
          {saving ? (
            <Loader2 aria-hidden="true" className="animate-spin" />
          ) : unit ? (
            <Save aria-hidden="true" />
          ) : (
            <Plus aria-hidden="true" />
          )}
          {saving ? "Guardando…" : unit ? "Guardar cambios" : "Crear unidad"}
        </Button>
      </DialogFooter>
    </form>
  );
}
