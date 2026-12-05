"use client";

import { Loader2, Plus, Save } from "lucide-react";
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
import { ApiError, topicsApi, unitsApi } from "@/lib/api/client";
import type { Topic, TopicInput, Unit } from "@/lib/api/types";
import { LIMITS, asSentence, validateTopic, type TopicFields } from "@/lib/content-validation";
import { hasErrors, type FieldErrors } from "@/lib/validation";
import { toRoman } from "@/lib/utils";
import { Field } from "./field";

export type TopicDialogState =
  | { mode: "create"; unit: Unit }
  | { mode: "edit"; unit: Unit; topic: Topic }
  | null;

type TopicDialogProps = {
  state: TopicDialogState;
  onClose: () => void;
  onSaved: (topic: Topic, unit: Unit, mode: "create" | "edit") => void;
  onMissing: () => void;
};

/** Agregar o editar un tema de una unidad. */
export function TopicDialog({ state, onClose, onSaved, onMissing }: TopicDialogProps) {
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
          <TopicForm
            key={shown.mode === "edit" ? `topic-${shown.topic.id}` : `new-${shown.unit.id}`}
            state={shown}
            onClose={onClose}
            onSaved={onSaved}
            onMissing={onMissing}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function TopicForm({
  state,
  onClose,
  onSaved,
  onMissing,
}: {
  state: NonNullable<TopicDialogState>;
  onClose: () => void;
  onSaved: (topic: Topic, unit: Unit, mode: "create" | "edit") => void;
  onMissing: () => void;
}) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const { unit } = state;
  const topic = state.mode === "edit" ? state.topic : null;
  const [added, setAdded] = useState(0);
  const position = topic
    ? unit.topics.findIndex((item) => item.id === topic.id) + 1
    : unit.topics.length + added + 1;
  const [fields, setFields] = useState<TopicFields>({
    title: topic?.title ?? "",
    description: topic?.description ?? "",
  });
  const [touched, setTouched] = useState<Partial<Record<keyof TopicFields, boolean>>>({});
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors<keyof TopicFields>>({});
  const [saving, setSaving] = useState<"save" | "again" | null>(null);
  const errors = validateTopic(fields);

  const props = (key: keyof TopicFields) => ({
    id: `${id}-${key}`,
    value: fields[key],
    onChange: (value: string) => {
      setFields((current) => ({ ...current, [key]: value }));
      setServerErrors((current) => ({ ...current, [key]: undefined }));
    },
    onBlur: () => setTouched((current) => ({ ...current, [key]: true })),
    error: (attempted || touched[key] ? errors[key] : undefined) ?? serverErrors[key],
  });

  const submit = async (again: boolean) => {
    if (saving) return;
    setAttempted(true);
    if (hasErrors(errors)) {
      notify.warning("Revisa el tema", { description: "Hay campos marcados en rojo." });
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    const title = fields.title.trim();
    const description = fields.description.trim();

    setSaving(again ? "again" : "save");
    try {
      if (!topic) {
        const created = await unitsApi.addTopic(unit.id, { title, description: description || null });
        notify.success(`Tema ${unit.number}.${position} agregado`, {
          description: unit.isPublished
            ? `Ya aparece en la Unidad ${toRoman(unit.number)}.`
            : `La Unidad ${toRoman(unit.number)} sigue oculta: publícala cuando esté lista.`,
        });
        onSaved(created, unit, "create");
        if (again) {
          setAdded((count) => count + 1);
          setFields({ title: "", description: "" });
          setTouched({});
          setAttempted(false);
          requestAnimationFrame(() => titleRef.current?.focus());
          return;
        }
      } else {
        const changes: Partial<TopicInput> = {};
        if (title !== topic.title) changes.title = title;
        if (description !== (topic.description ?? "")) changes.description = description || null;
        if (Object.keys(changes).length === 0) {
          notify.info("No hiciste cambios", { description: `El tema ${unit.number}.${position} sigue igual.` });
          onClose();
          return;
        }
        const updated = await topicsApi.update(topic.id, changes);
        notify.success(`Tema ${unit.number}.${position} guardado`, {
          description: "Tus estudiantes ya ven los cambios.",
        });
        onSaved(updated, unit, "edit");
      }
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.fields) {
        const mapped: FieldErrors<keyof TopicFields> = {};
        if (error.fields.title) mapped.title = asSentence(error.fields.title);
        if (error.fields.description) mapped.description = asSentence(error.fields.description);
        setServerErrors(mapped);
      }
      notify.error(topic ? "No se pudo guardar el tema" : "No se pudo agregar el tema", error);
      if (error instanceof ApiError && error.status === 404) {
        onMissing();
        onClose();
      }
    } finally {
      setSaving(null);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit(false);
  };

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex flex-col">
      <DialogHeader className="gap-1 px-4 pt-4 pb-3 sm:px-5 sm:pt-5">
        <DialogTitle className="text-lg font-semibold">
          {topic ? `Editar tema ${unit.number}.${position}` : `Nuevo tema ${unit.number}.${position}`}
        </DialogTitle>
        <DialogDescription>
          Unidad {toRoman(unit.number)} · {unit.title}
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-4 px-4 pb-5 sm:px-5">
        <Field
          {...props("title")}
          inputRef={titleRef}
          label="Título del tema"
          max={LIMITS.topicTitle}
          placeholder="Por ejemplo, Procesos de llegadas y de servicios."
        />
        <Field
          {...props("description")}
          label="Descripción"
          optional
          multiline
          rows={3}
          max={LIMITS.topicDescription}
          help="Detalles, lecturas o indicaciones que ayuden a estudiar el tema."
        />
        {added > 0 ? (
          <p role="status" className="text-sm text-[#14532D]">
            {added === 1 ? "Agregaste 1 tema." : `Agregaste ${added} temas.`} Escribe el siguiente o cierra cuando
            termines.
          </p>
        ) : null}
      </div>

      <DialogFooter className="sticky bottom-0 mx-0 mb-0 bg-[#F9FAFB]">
        <DialogClose render={<Button type="button" variant="outline" />}>
          {added > 0 ? "Listo" : "Cancelar"}
        </DialogClose>
        {!topic ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => void submit(true)}
            disabled={saving !== null}
            focusableWhenDisabled
            aria-busy={saving === "again" || undefined}
          >
            {saving === "again" ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Plus aria-hidden="true" />}
            Guardar y agregar otro
          </Button>
        ) : null}
        <Button type="submit" disabled={saving !== null} focusableWhenDisabled aria-busy={saving === "save" || undefined}>
          {saving === "save" ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Save aria-hidden="true" />}
          {saving === "save" ? "Guardando…" : topic ? "Guardar cambios" : "Agregar tema"}
        </Button>
      </DialogFooter>
    </form>
  );
}
