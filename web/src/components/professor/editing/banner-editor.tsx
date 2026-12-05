"use client";

import { ImageIcon, Loader2, RotateCcw, Save } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Hint } from "@/components/professor/appearance/hint";
import { notify } from "@/components/professor/appearance/notify";
import { Button } from "@/components/ui/button";
import { ApiError, courseApi } from "@/lib/api/client";
import type { Course } from "@/lib/api/types";
import {
  DEFAULT_OVERLAY,
  LIMITS,
  OVERLAY_MAX,
  asSentence,
  toCourseInput,
  validateBanner,
  type BannerFields,
} from "@/lib/content-validation";
import { hasErrors, type FieldErrors } from "@/lib/validation";
import { EditorBody, EditorFooter, EditorSheet } from "./editor-sheet";
import { Field } from "./field";
import { ImageDropzone } from "./image-dropzone";
import { useImageFile } from "./use-image-file";

export type BannerPreview = {
  title: string;
  subtitle: string;
  overlay: number;
  imageUrl: string | null;
};

type BannerEditorProps = {
  open: boolean;
  course: Course;
  onClose: () => void;
  /** Valores en edición, para mostrarlos en vivo en el banner de la página. */
  onPreviewChange: (preview: BannerPreview | null) => void;
  onSaved: (course: Course) => void;
};

export function BannerEditor({ open, course, onClose, onPreviewChange, onSaved }: BannerEditorProps) {
  const [dirty, setDirty] = useState(false);

  const close = () => {
    setDirty(false);
    onClose();
  };

  return (
    <EditorSheet
      open={open}
      onClose={close}
      icon={ImageIcon}
      title="Editar banner"
      description="La portada de la materia. Los cambios se ven en la página mientras editas."
      dirty={dirty}
      unsavedLabel="cambios del banner sin guardar"
    >
      <BannerForm
        course={course}
        onDirtyChange={setDirty}
        onPreviewChange={onPreviewChange}
        onCancel={close}
        onSaved={(saved) => {
          onSaved(saved);
          close();
        }}
      />
    </EditorSheet>
  );
}

type BannerFormProps = {
  course: Course;
  onDirtyChange: (dirty: boolean) => void;
  onPreviewChange: (preview: BannerPreview | null) => void;
  onCancel: () => void;
  onSaved: (course: Course) => void;
};

function BannerForm({ course, onDirtyChange, onPreviewChange, onCancel, onSaved }: BannerFormProps) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const image = useImageFile();
  const [fields, setFields] = useState<BannerFields>({
    bannerTitle: course.bannerTitle ?? course.name,
    bannerSubtitle: course.bannerSubtitle ?? "",
  });
  const [overlay, setOverlay] = useState(course.bannerOverlay);
  const [touched, setTouched] = useState<Partial<Record<keyof BannerFields, boolean>>>({});
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors<keyof BannerFields | "image">>({});
  const [saving, setSaving] = useState(false);

  const errors = validateBanner(fields);
  const visibleError = (key: keyof BannerFields) =>
    (attempted || touched[key] ? errors[key] : undefined) ?? serverErrors[key];
  const fileError = image.error ?? serverErrors.image;

  const textChanged =
    fields.bannerTitle.trim() !== (course.bannerTitle ?? course.name) ||
    fields.bannerSubtitle.trim() !== (course.bannerSubtitle ?? "") ||
    overlay !== course.bannerOverlay;
  const dirty = textChanged || image.file !== null;

  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const imageUrl = image.previewUrl ?? course.bannerUrl;
  const previewTitle = fields.bannerTitle.trim() || course.name;
  const previewSubtitle = fields.bannerSubtitle.trim();

  useEffect(() => {
    onPreviewChange({ title: previewTitle, subtitle: previewSubtitle, overlay, imageUrl });
  }, [previewTitle, previewSubtitle, overlay, imageUrl, onPreviewChange]);

  const setField = (key: keyof BannerFields, value: string) => {
    setFields((current) => ({ ...current, [key]: value }));
    setServerErrors((current) => ({ ...current, [key]: undefined }));
  };

  const handleSelect = async (file: File) => {
    setServerErrors((current) => ({ ...current, image: undefined }));
    const result = await image.select(file);
    if (!result.ok) notify.warning("Esa imagen no sirve", { description: result.message });
  };

  const handleClear = () => {
    image.clear();
    if (fileRef.current) fileRef.current.value = "";
    fileRef.current?.focus();
  };

  const focusFirstInvalid = () =>
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setAttempted(true);
    if (image.checking) {
      notify.info("Espera un momento", { description: "Todavía estamos revisando la imagen." });
      return;
    }
    if (hasErrors(errors) || (image.file && !image.valid)) {
      notify.warning("Revisa el banner", { description: "Hay campos marcados en rojo." });
      focusFirstInvalid();
      return;
    }
    if (!dirty) {
      notify.info("No hiciste cambios", { description: "El banner sigue igual." });
      onCancel();
      return;
    }

    setSaving(true);
    let saved = course;
    try {
      if (image.file) {
        const form = new FormData();
        form.append("image", image.file);
        saved = (await courseApi.uploadBanner(form)).course;
      }
    } catch (error) {
      setSaving(false);
      if (error instanceof ApiError && error.fields?.image) {
        setServerErrors((current) => ({ ...current, image: asSentence(error.fields!.image) }));
      }
      notify.error("No se pudo subir la imagen", error);
      focusFirstInvalid();
      return;
    }

    try {
      if (textChanged) {
        saved = (
          await courseApi.update({
            ...toCourseInput(saved),
            bannerTitle: fields.bannerTitle.trim(),
            bannerSubtitle: fields.bannerSubtitle.trim(),
            bannerOverlay: overlay,
          })
        ).course;
      }
      notify.success("Banner actualizado", {
        description: image.file ? "Tus estudiantes ya ven la nueva portada." : "Tus estudiantes ya ven los cambios.",
      });
      onSaved(saved);
    } catch (error) {
      if (error instanceof ApiError && error.fields) {
        const mapped: FieldErrors<keyof BannerFields> = {};
        if (error.fields.bannerTitle) mapped.bannerTitle = asSentence(error.fields.bannerTitle);
        if (error.fields.bannerSubtitle) mapped.bannerSubtitle = asSentence(error.fields.bannerSubtitle);
        setServerErrors(mapped);
      }
      notify.error(image.file ? "La imagen se guardó, pero los textos no" : "No se pudo guardar el banner", error);
      if (image.file) onSaved(saved);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <EditorBody className="flex flex-col gap-5">
        <figure>
          <figcaption className="mb-1.5 text-sm font-semibold">Vista previa</figcaption>
          <div className="relative isolate aspect-[16/9] overflow-hidden rounded-xl bg-[#1F2937] ring-1 ring-black/10">
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- puede ser una imagen local (blob:)
              <img src={imageUrl} alt="" className="absolute inset-0 -z-20 size-full object-cover object-[60%_center]" />
            ) : null}
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10"
              style={{ backgroundColor: `rgb(0 0 0 / ${overlay / 100})` }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgb(0_0_0/0.6)_0%,rgb(0_0_0/0.15)_60%,transparent_100%)]"
            />
            <div className="flex h-full flex-col justify-end p-4 text-white" style={{ fontFamily: "var(--font-site)" }}>
              <p className="max-w-[18ch] text-[1.6rem] leading-[1.1] font-bold text-balance [text-shadow:0_2px_18px_rgb(0_0_0/0.35)] @md/panel:text-[2rem]">
                {previewTitle}
              </p>
              {previewSubtitle ? (
                <p className="mt-2 line-clamp-2 max-w-[40ch] text-sm text-white/90">{previewSubtitle}</p>
              ) : null}
            </div>
          </div>
        </figure>

        <div>
          <label htmlFor={`${id}-image`} className="block text-sm font-semibold">
            Imagen de portada
          </label>
          <ImageDropzone
            id={`${id}-image`}
            inputRef={fileRef}
            file={image.file}
            previewUrl={image.previewUrl}
            invalid={Boolean(fileError)}
            describedBy={`${id}-image-help`}
            prompt="Arrastra otra foto aquí o"
            onSelect={handleSelect}
            onClear={handleClear}
          />
          <p
            id={`${id}-image-help`}
            role={fileError ? "alert" : undefined}
            className={
              fileError
                ? "mt-1.5 text-sm leading-snug font-medium text-destructive"
                : "mt-1.5 text-xs leading-snug text-muted-foreground"
            }
          >
            {fileError ??
              (image.file
                ? "Se reemplaza la imagen actual al guardar."
                : "Conviene una foto horizontal de al menos 1600 px de ancho.")}
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor={`${id}-overlay`} className="block text-sm font-semibold">
              Oscurecer la foto
            </label>
            <output htmlFor={`${id}-overlay`} className="text-sm font-semibold tabular-nums">
              {overlay} %
            </output>
          </div>
          <input
            id={`${id}-overlay`}
            type="range"
            min={0}
            max={OVERLAY_MAX}
            step={1}
            value={overlay}
            onChange={(event) => setOverlay(Number(event.target.value))}
            aria-valuetext={`${overlay} %`}
            aria-describedby={`${id}-overlay-help`}
            className="mt-2 h-2 w-full cursor-pointer accent-[#1D4ED8]"
          />
          <div aria-hidden="true" className="mt-1 flex justify-between text-xs text-muted-foreground">
            <span>Sin oscurecer</span>
            <span>Muy oscura</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <p id={`${id}-overlay-help`} className="text-xs leading-snug text-muted-foreground">
              Más oscuro hace que el título se lea mejor sobre la foto.
            </p>
            {overlay !== DEFAULT_OVERLAY ? (
              <Button type="button" variant="ghost" size="xs" onClick={() => setOverlay(DEFAULT_OVERLAY)}>
                <RotateCcw aria-hidden="true" />
                Restablecer ({DEFAULT_OVERLAY} %)
              </Button>
            ) : null}
          </div>
          <div aria-live="polite" className="empty:hidden">
            {overlay < 20 && imageUrl ? (
              <Hint tone="warning" title="El título puede costar leerse" className="mt-2">
                Con tan poco oscurecimiento, las partes claras de la foto compiten con el texto. Prueba con 30 % o más.
              </Hint>
            ) : null}
          </div>
        </div>

        <Field
          id={`${id}-title`}
          label="Título"
          value={fields.bannerTitle}
          onChange={(value) => setField("bannerTitle", value)}
          onBlur={() => setTouched((current) => ({ ...current, bannerTitle: true }))}
          error={visibleError("bannerTitle")}
          help="El texto grande del banner. Suele ser el nombre de la materia."
          max={LIMITS.bannerTitle}
        />
        <Field
          id={`${id}-subtitle`}
          label="Subtítulo"
          optional
          multiline
          rows={2}
          value={fields.bannerSubtitle}
          onChange={(value) => setField("bannerSubtitle", value)}
          onBlur={() => setTouched((current) => ({ ...current, bannerSubtitle: true }))}
          error={visibleError("bannerSubtitle")}
          help="Una frase corta que explique de qué trata la materia."
          max={LIMITS.bannerSubtitle}
        />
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
