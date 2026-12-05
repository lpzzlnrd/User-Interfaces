"use client";

import { ArrowDown, ArrowUp, Check, ImageOff, Images, Loader2, Save, Trash2, Undo2 } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { notify } from "@/components/professor/appearance/notify";
import { Button } from "@/components/ui/button";
import { ApiError, galleryApi } from "@/lib/api/client";
import type { GalleryImage, GalleryUpdate } from "@/lib/api/types";
import { LIMITS, asSentence, validateImage, type ImageFields } from "@/lib/content-validation";
import { hasErrors, type FieldErrors } from "@/lib/validation";
import { cn } from "@/lib/utils";
import { EditorBody, EditorSheet } from "./editor-sheet";
import { Field } from "./field";
import { GalleryUploadForm, UPLOAD_INPUT_ID } from "./gallery-upload-form";

/** Qué recibe el foco al abrir: el formulario para subir o una foto concreta. */
export type GalleryFocus = { target: "upload" } | { target: number };

type GalleryEditorProps = {
  open: boolean;
  images: GalleryImage[];
  focus: GalleryFocus | null;
  onClose: () => void;
  /** Cambio local inmediato (se reemplaza con los datos del servidor al actualizar). */
  onImagesChange: (update: (images: GalleryImage[]) => GalleryImage[]) => void;
  onRefresh: () => void;
  onDelete: (image: GalleryImage) => void;
  /** Diálogos que se abren desde el panel (confirmar eliminación). */
  children?: ReactNode;
};

const titleInputId = (imageId: number) => `gallery-${imageId}-title`;

export function GalleryEditor({
  open,
  images,
  focus,
  onClose,
  onImagesChange,
  onRefresh,
  onDelete,
  children,
}: GalleryEditorProps) {
  const [dirty, setDirty] = useState(false);

  const close = () => {
    setDirty(false);
    onClose();
  };

  return (
    <EditorSheet
      open={open}
      onClose={close}
      icon={Images}
      title="Editar galería"
      description="Sube fotos, cambia sus títulos y pies, ordénalas o quítalas. Cada cambio se guarda al instante."
      dirty={dirty}
      unsavedLabel="cambios sin guardar en la galería"
      size="lg"
      initialFocus={(openType) => {
        if (openType === "touch" || !focus) return true;
        return document.getElementById(focus.target === "upload" ? UPLOAD_INPUT_ID : titleInputId(focus.target));
      }}
    >
      <GalleryEditorContent
        images={images}
        highlightId={focus && focus.target !== "upload" ? focus.target : null}
        onDirtyChange={setDirty}
        onImagesChange={onImagesChange}
        onRefresh={onRefresh}
        onDelete={onDelete}
      />
      {children}
    </EditorSheet>
  );
}

type Draft = Partial<ImageFields>;

function GalleryEditorContent({
  images,
  highlightId: initialHighlight,
  onDirtyChange,
  onImagesChange,
  onRefresh,
  onDelete,
}: {
  images: GalleryImage[];
  highlightId: number | null;
  onDirtyChange: (dirty: boolean) => void;
  onImagesChange: (update: (images: GalleryImage[]) => GalleryImage[]) => void;
  onRefresh: () => void;
  onDelete: (image: GalleryImage) => void;
}) {
  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [uploadDirty, setUploadDirty] = useState(false);
  const [moving, setMoving] = useState(false);
  const [highlightId, setHighlightId] = useState(initialHighlight);
  const [announcement, setAnnouncement] = useState("");

  const dirtyIds = Object.keys(drafts).map(Number).filter((id) => images.some((image) => image.id === id));
  useEffect(() => onDirtyChange(uploadDirty || dirtyIds.length > 0), [uploadDirty, dirtyIds.length, onDirtyChange]);

  const setDraft = useCallback((image: GalleryImage, draft: Draft | null) => {
    setDrafts((current) => {
      const next = { ...current };
      const merged = draft ? { ...current[image.id], ...draft } : null;
      const changed =
        merged &&
        ((merged.title !== undefined && merged.title !== image.title) ||
          (merged.caption !== undefined && merged.caption !== (image.caption ?? "")));
      if (changed) next[image.id] = merged;
      else delete next[image.id];
      return next;
    });
  }, []);

  const move = async (image: GalleryImage, delta: -1 | 1, button: "up" | "down") => {
    const from = images.findIndex((item) => item.id === image.id);
    const to = from + delta;
    if (moving || from === -1 || to < 0 || to >= images.length) return;
    const previous = images;
    const next = [...images];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    const reordered = next.map((item, index) => ({ ...item, position: index + 1 }));

    setMoving(true);
    onImagesChange(() => reordered);
    // El foco sigue a la foto movida; si llegó a un extremo, pasa a la otra flecha.
    const edge = (button === "up" && to === 0) || (button === "down" && to === images.length - 1);
    requestAnimationFrame(() =>
      document.getElementById(`gallery-${image.id}-${edge ? (button === "up" ? "down" : "up") : button}`)?.focus(),
    );
    const message = `«${image.title}» ahora es la foto ${to + 1} de ${images.length}.`;
    setAnnouncement(message);
    try {
      await galleryApi.reorder(reordered.map((item) => item.id));
      notify.success("Orden guardado", { id: "gallery-order", description: message });
      onRefresh();
    } catch (error) {
      onImagesChange(() => previous);
      notify.error("No se pudo cambiar el orden", error, { id: "gallery-order" });
      if (error instanceof ApiError && error.status === 400) onRefresh();
    } finally {
      setMoving(false);
    }
  };

  return (
    <EditorBody className="flex flex-col gap-6">
      <GalleryUploadForm
        onDirtyChange={setUploadDirty}
        onUploaded={(image) => {
          onImagesChange((current) => [...current, image]);
          setHighlightId(image.id);
          onRefresh();
          requestAnimationFrame(() =>
            document.getElementById(`gallery-card-${image.id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }),
          );
        }}
      />

      <section aria-labelledby="gallery-list-title">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 id="gallery-list-title" className="text-base font-semibold">
            Fotos de la galería <span className="font-normal text-muted-foreground">({images.length})</span>
          </h3>
          {images.length > 1 ? (
            <p className="text-xs text-muted-foreground">El orden es el mismo de la página. Usa las flechas para moverlas.</p>
          ) : null}
        </div>
        <p aria-live="polite" className="sr-only">
          {announcement}
        </p>

        {images.length === 0 ? (
          <div className="mt-3 flex flex-col items-start gap-3 rounded-2xl border border-dashed border-[#C4C9D2] bg-[#F9FAFB] p-5">
            <span aria-hidden="true" className="grid size-11 place-items-center rounded-xl bg-white text-[#4B5563] ring-1 ring-black/10">
              <ImageOff className="size-5" />
            </span>
            <div>
              <p className="font-semibold">La galería está vacía</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Las fotos ayudan a que la materia se sienta cercana. Sube la primera con el formulario de arriba.
              </p>
            </div>
            <Button type="button" onClick={() => document.getElementById(UPLOAD_INPUT_ID)?.focus()}>
              Agrega la primera foto
            </Button>
          </div>
        ) : (
          <ol className="mt-3 flex flex-col gap-3" aria-busy={moving || undefined}>
            {images.map((image, index) => (
              <GalleryCard
                key={image.id}
                image={image}
                index={index}
                total={images.length}
                draft={drafts[image.id]}
                highlighted={highlightId === image.id}
                moving={moving}
                onDraftChange={(draft) => setDraft(image, draft)}
                onSaved={(updated) => {
                  setDraft(image, null);
                  onImagesChange((current) => current.map((item) => (item.id === updated.id ? updated : item)));
                  onRefresh();
                }}
                onMissing={onRefresh}
                onMove={(delta, button) => void move(image, delta, button)}
                onDelete={() => onDelete(image)}
              />
            ))}
          </ol>
        )}
      </section>
    </EditorBody>
  );
}

type GalleryCardProps = {
  image: GalleryImage;
  index: number;
  total: number;
  draft: Draft | undefined;
  highlighted: boolean;
  moving: boolean;
  onDraftChange: (draft: Draft | null) => void;
  onSaved: (image: GalleryImage) => void;
  onMissing: () => void;
  onMove: (delta: -1 | 1, button: "up" | "down") => void;
  onDelete: () => void;
};

function GalleryCard({
  image,
  index,
  total,
  draft,
  highlighted,
  moving,
  onDraftChange,
  onSaved,
  onMissing,
  onMove,
  onDelete,
}: GalleryCardProps) {
  const base = `gallery-${image.id}`;
  const values: ImageFields = {
    title: draft?.title ?? image.title,
    caption: draft?.caption ?? image.caption ?? "",
  };
  const dirty = draft !== undefined;
  const errors = validateImage(values);
  const [touched, setTouched] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors<keyof ImageFields>>({});
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    if (!justSaved) return;
    const timer = window.setTimeout(() => setJustSaved(false), 2500);
    return () => window.clearTimeout(timer);
  }, [justSaved]);

  const error = (key: keyof ImageFields) => (touched ? errors[key] : undefined) ?? serverErrors[key];

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (saving || !dirty) return;
    setTouched(true);
    if (hasErrors(errors)) {
      notify.warning("Revisa la foto", { description: errors.title ?? errors.caption });
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    const changes: GalleryUpdate = {};
    if (values.title.trim() !== image.title) changes.title = values.title.trim();
    if (values.caption.trim() !== (image.caption ?? "")) changes.caption = values.caption.trim();
    if (Object.keys(changes).length === 0) {
      onDraftChange(null);
      return;
    }
    setSaving(true);
    try {
      const updated = await galleryApi.update(image.id, changes);
      notify.success("Foto actualizada", { description: `«${updated.title}» ya se ve así en la galería.` });
      setServerErrors({});
      setTouched(false);
      setJustSaved(true);
      onSaved(updated);
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        setServerErrors({
          title: err.fields.title ? asSentence(err.fields.title) : undefined,
          caption: err.fields.caption ? asSentence(err.fields.caption) : undefined,
        });
      }
      notify.error("No se pudo guardar la foto", err);
      if (err instanceof ApiError && err.status === 404) onMissing();
    } finally {
      setSaving(false);
    }
  };

  return (
    <li
      id={`gallery-card-${image.id}`}
      className={cn(
        "scroll-mt-4 rounded-2xl border bg-white p-3 shadow-xs transition-shadow",
        dirty && "border-[#93C5FD] ring-2 ring-[#BFDBFE]",
        highlighted && "row-highlight",
      )}
    >
      <form noValidate onSubmit={save} className="flex flex-col gap-3 @md/panel:flex-row">
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-[#E5E7EB] @md/panel:w-40 @md/panel:self-start">
          <Image src={image.url} alt="" fill sizes="(min-width: 640px) 160px, 92vw" className="object-cover" />
          <span className="absolute top-2 left-2 grid h-7 min-w-7 place-items-center rounded-full bg-[#111827]/80 px-2 text-xs font-bold text-white tabular-nums">
            <span className="sr-only">Posición </span>
            {index + 1}
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <Field
            id={titleInputId(image.id)}
            label="Título"
            value={values.title}
            onChange={(value) => {
              onDraftChange({ title: value });
              setServerErrors((current) => ({ ...current, title: undefined }));
            }}
            onBlur={() => setTouched(true)}
            error={error("title")}
            max={LIMITS.imageTitle}
          />
          <Field
            id={`${base}-caption`}
            label="Pie de foto"
            optional
            multiline
            rows={2}
            value={values.caption}
            onChange={(value) => {
              onDraftChange({ caption: value });
              setServerErrors((current) => ({ ...current, caption: undefined }));
            }}
            onBlur={() => setTouched(true)}
            error={error("caption")}
            max={LIMITS.imageCaption}
            help="También es el texto alternativo de la imagen."
          />

          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              id={`${base}-up`}
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => onMove(-1, "up")}
              disabled={index === 0 || moving}
              focusableWhenDisabled
              aria-label={`Subir «${image.title}» una posición`}
              title="Subir"
            >
              <ArrowUp aria-hidden="true" />
            </Button>
            <Button
              id={`${base}-down`}
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => onMove(1, "down")}
              disabled={index === total - 1 || moving}
              focusableWhenDisabled
              aria-label={`Bajar «${image.title}» una posición`}
              title="Bajar"
            >
              <ArrowDown aria-hidden="true" />
            </Button>
            <div className="ml-auto flex items-center gap-1.5">
              {dirty ? (
                <>
                  <Button type="button" variant="ghost" size="sm" onClick={() => onDraftChange(null)} disabled={saving}>
                    <Undo2 aria-hidden="true" />
                    Descartar
                  </Button>
                  <Button type="submit" size="sm" disabled={saving} focusableWhenDisabled aria-busy={saving || undefined}>
                    {saving ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Save aria-hidden="true" />}
                    {saving ? "Guardando…" : "Guardar"}
                  </Button>
                </>
              ) : (
                <>
                  {justSaved ? (
                    <span role="status" className="mr-1 inline-flex items-center gap-1 text-sm font-medium text-[#15803D]">
                      <Check aria-hidden="true" className="size-4" />
                      Guardado
                    </span>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onDelete}
                    className="text-destructive hover:bg-destructive/10"
                    aria-label={`Eliminar la foto «${image.title}»`}
                  >
                    <Trash2 aria-hidden="true" />
                    Eliminar
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </form>
    </li>
  );
}
