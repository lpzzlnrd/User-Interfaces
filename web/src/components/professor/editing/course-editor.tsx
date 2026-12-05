"use client";

import { BookOpen, Loader2, Save } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { notify } from "@/components/professor/appearance/notify";
import { Button } from "@/components/ui/button";
import { ApiError, courseApi } from "@/lib/api/client";
import type { Course } from "@/lib/api/types";
import { LIMITS, asSentence, toCourseInput, validateCourse, type CourseFields } from "@/lib/content-validation";
import { hasErrors, type FieldErrors } from "@/lib/validation";
import { EditorBody, EditorFooter, EditorSheet } from "./editor-sheet";
import { Field } from "./field";

export type CourseSection = "materia" | "contacto";

type CourseEditorProps = {
  open: boolean;
  course: Course;
  /** Sección que recibe el foco al abrir (desde el footer, el contacto). */
  section: CourseSection;
  onClose: () => void;
  onSaved: (course: Course) => void;
};

const FIELD_KEYS: (keyof CourseFields)[] = ["name", "code", "description", "professorName", "professorEmail", "schedule"];

function initialFields(course: Course): CourseFields {
  const input = toCourseInput(course);
  return {
    name: input.name,
    code: input.code,
    description: input.description,
    professorName: input.professorName,
    professorEmail: input.professorEmail,
    schedule: input.schedule,
  };
}

export function CourseEditor({ open, course, section, onClose, onSaved }: CourseEditorProps) {
  const id = useId();
  const [dirty, setDirty] = useState(false);

  const close = () => {
    setDirty(false);
    onClose();
  };

  return (
    <EditorSheet
      open={open}
      onClose={close}
      icon={BookOpen}
      title="Datos de la materia"
      description="Lo que aparece en «Sobre la materia», en la tarjeta del banner y en el pie de página."
      dirty={dirty}
      unsavedLabel="cambios en los datos de la materia sin guardar"
      initialFocus={(openType) =>
        // En pantallas táctiles no se enfoca un campo para no abrir el teclado de golpe.
        openType === "touch" || document.getElementById(`${id}-${section === "contacto" ? "professorName" : "name"}`)
      }
    >
      <CourseForm
        idPrefix={id}
        course={course}
        onDirtyChange={setDirty}
        onCancel={close}
        onSaved={(saved) => {
          onSaved(saved);
          close();
        }}
      />
    </EditorSheet>
  );
}

type CourseFormProps = {
  idPrefix: string;
  course: Course;
  onDirtyChange: (dirty: boolean) => void;
  onCancel: () => void;
  onSaved: (course: Course) => void;
};

function CourseForm({ idPrefix: id, course, onDirtyChange, onCancel, onSaved }: CourseFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [initial] = useState(() => initialFields(course));
  const [fields, setFields] = useState<CourseFields>(initial);
  const [touched, setTouched] = useState<Partial<Record<keyof CourseFields, boolean>>>({});
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors<keyof CourseFields>>({});
  const [saving, setSaving] = useState(false);

  const errors = validateCourse(fields);
  const changed = FIELD_KEYS.filter((key) => fields[key].trim() !== initial[key].trim());
  const dirty = changed.length > 0;

  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const setField = (key: keyof CourseFields, value: string) => {
    setFields((current) => ({ ...current, [key]: value }));
    setServerErrors((current) => ({ ...current, [key]: undefined }));
  };

  const props = (key: keyof CourseFields) => ({
    id: `${id}-${key}`,
    value: fields[key],
    onChange: (value: string) => setField(key, value),
    onBlur: () => setTouched((current) => ({ ...current, [key]: true })),
    error: (attempted || touched[key] ? errors[key] : undefined) ?? serverErrors[key],
  });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setAttempted(true);
    if (hasErrors(errors)) {
      notify.warning("Revisa los datos", { description: "Hay campos marcados en rojo." });
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    if (!dirty) {
      notify.info("No hiciste cambios", { description: "Los datos de la materia siguen igual." });
      onCancel();
      return;
    }

    setSaving(true);
    try {
      const trimmed = Object.fromEntries(FIELD_KEYS.map((key) => [key, fields[key].trim()])) as CourseFields;
      const { course: saved } = await courseApi.update({ ...toCourseInput(course), ...trimmed });
      notify.success("Datos de la materia guardados", {
        description:
          changed.length === 1 ? "Se actualizó 1 dato en la página." : `Se actualizaron ${changed.length} datos en la página.`,
      });
      onSaved(saved);
    } catch (error) {
      if (error instanceof ApiError && error.fields) {
        const mapped: FieldErrors<keyof CourseFields> = {};
        for (const key of FIELD_KEYS) if (error.fields[key]) mapped[key] = asSentence(error.fields[key]);
        setServerErrors(mapped);
        requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      }
      notify.error("No se pudieron guardar los datos", error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <EditorBody className="flex flex-col gap-6">
        <fieldset className="flex min-w-0 flex-col gap-4">
          <legend className="mb-3 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            La materia
          </legend>
          <Field {...props("name")} label="Nombre de la materia" max={LIMITS.courseName} />
          <Field
            {...props("code")}
            label="Código"
            optional
            max={LIMITS.code}
            placeholder="Por ejemplo, MCU08304"
            inputClassName="max-w-60"
          />
          <Field
            {...props("description")}
            label="Descripción"
            multiline
            rows={7}
            max={LIMITS.description}
            help="Deja una línea en blanco entre párrafos. El primero también se muestra en el pie de página."
          />
        </fieldset>

        <fieldset className="flex min-w-0 flex-col gap-4">
          <legend className="mb-3 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Profesor y horario
          </legend>
          <Field
            {...props("professorName")}
            label="Nombre del profesor"
            max={LIMITS.professorName}
            autoComplete="name"
          />
          <Field
            {...props("professorEmail")}
            label="Correo del profesor"
            type="email"
            max={LIMITS.professorEmail}
            autoComplete="email"
            help="Los estudiantes lo usan para escribirte desde la página."
          />
          <Field
            {...props("schedule")}
            label="Horario"
            optional
            max={LIMITS.schedule}
            placeholder="Por ejemplo, lunes y miércoles de 8:00 a 10:00"
          />
        </fieldset>
      </EditorBody>

      <EditorFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          Cancelar
        </Button>
        <Button type="submit" disabled={saving} focusableWhenDisabled aria-busy={saving || undefined}>
          {saving ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Save aria-hidden="true" />}
          {saving ? "Guardando…" : "Guardar cambios"}
        </Button>
      </EditorFooter>
    </form>
  );
}
