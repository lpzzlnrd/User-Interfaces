"use client";

import { ImagePlus, Loader2, Upload } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { notify } from "@/components/professor/appearance/notify";
import { Button } from "@/components/ui/button";
import { ApiError, galleryApi } from "@/lib/api/client";
import type { GalleryImage } from "@/lib/api/types";
import { LIMITS, asSentence, validateImage, type ImageFields } from "@/lib/content-validation";
import { suggestImageTitle } from "@/lib/image-file";
import { hasErrors, type FieldErrors } from "@/lib/validation";
import { Field } from "./field";
import { ImageDropzone } from "./image-dropzone";
import { useImageFile } from "./use-image-file";

export const UPLOAD_INPUT_ID = "gallery-upload-file";

type GalleryUploadFormProps = {
  onDirtyChange: (dirty: boolean) => void;
  onUploaded: (image: GalleryImage) => void;
};

/** "Agregar foto": archivo, título, pie y vista previa de cómo se verá en la galería. */
export function GalleryUploadForm({ onDirtyChange, onUploaded }: GalleryUploadFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const image = useImageFile();
  const [fields, setFields] = useState<ImageFields>({ title: "", caption: "" });
  const [titleEdited, setTitleEdited] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors<keyof ImageFields | "image">>({});
  const [uploading, setUploading] = useState(false);

  const errors = validateImage(fields);
  const dirty = image.file !== null || fields.title.trim() !== "" || fields.caption.trim() !== "";
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const fileError =
    image.error ?? serverErrors.image ?? (attempted && !image.file ? "Elige la foto que quieres subir." : undefined);
  const fieldError = (key: keyof ImageFields) => (attempted ? errors[key] : undefined) ?? serverErrors[key];

  const setField = (key: keyof ImageFields, value: string) => {
    setFields((current) => ({ ...current, [key]: value }));
    setServerErrors((current) => ({ ...current, [key]: undefined }));
    if (key === "title") setTitleEdited(true);
  };

  const handleSelect = async (file: File) => {
    setServerErrors((current) => ({ ...current, image: undefined }));
    const result = await image.select(file);
    if (!result.ok) {
      notify.warning("Esa imagen no sirve", { description: result.message });
      return;
    }
    if (!titleEdited || !fields.title.trim()) {
      setFields((current) => ({ ...current, title: suggestImageTitle(file.name) }));
      setTitleEdited(false);
    }
  };

  const handleClear = () => {
    image.clear();
    if (fileRef.current) fileRef.current.value = "";
    if (!titleEdited) setFields((current) => ({ ...current, title: "" }));
    fileRef.current?.focus();
  };

  const reset = () => {
    image.clear();
    if (fileRef.current) fileRef.current.value = "";
    setFields({ title: "", caption: "" });
    setTitleEdited(false);
    setAttempted(false);
    setServerErrors({});
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (uploading) return;
    setAttempted(true);
    if (image.checking) {
      notify.info("Espera un momento", { description: "Todavía estamos revisando la imagen." });
      return;
    }
    if (!image.valid || hasErrors(errors)) {
      notify.warning("Revisa la foto nueva", { description: "Hay campos marcados en rojo." });
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }

    const form = new FormData();
    form.append("title", fields.title.trim());
    form.append("caption", fields.caption.trim());
    form.append("image", image.file!);

    setUploading(true);
    try {
      const created = await galleryApi.create(form);
      notify.success("Foto agregada", { description: `«${created.title}» ya aparece al final de la galería.` });
      reset();
      onUploaded(created);
    } catch (error) {
      if (error instanceof ApiError && error.fields) {
        setServerErrors({
          image: error.fields.image ? asSentence(error.fields.image) : undefined,
          title: error.fields.title ? asSentence(error.fields.title) : undefined,
          caption: error.fields.caption ? asSentence(error.fields.caption) : undefined,
        });
        requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      }
      notify.error("No se pudo subir la foto", error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <section aria-labelledby="gallery-upload-title" className="rounded-2xl border bg-white shadow-sm">
      <div className="flex items-start gap-3 border-b px-3.5 py-3 sm:px-4">
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#DBEAFE] text-[#1D4ED8]">
          <ImagePlus className="size-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id="gallery-upload-title" className="text-base font-semibold">
            Agregar foto
          </h3>
          <p className="mt-0.5 text-[0.8125rem] leading-snug text-muted-foreground">
            Se agrega al final de la galería. Luego puedes moverla.
          </p>
        </div>
      </div>

      <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex flex-col gap-4 px-3.5 py-4 sm:px-4">
        <div>
          <label htmlFor={UPLOAD_INPUT_ID} className="block text-sm font-semibold">
            Foto
          </label>
          <ImageDropzone
            id={UPLOAD_INPUT_ID}
            inputRef={fileRef}
            file={image.file}
            previewUrl={image.previewUrl}
            invalid={Boolean(fileError)}
            describedBy="gallery-upload-file-help"
            disabled={uploading}
            onSelect={handleSelect}
            onClear={handleClear}
          />
          <p
            id="gallery-upload-file-help"
            role={fileError ? "alert" : undefined}
            className={
              fileError
                ? "mt-1.5 text-sm leading-snug font-medium text-destructive"
                : "mt-1.5 text-xs leading-snug text-muted-foreground"
            }
          >
            {fileError ?? "Una foto horizontal se ve mejor: en la galería se recorta en formato 4:3."}
          </p>
        </div>

        <div className="flex flex-col gap-4 @md/panel:flex-row">
          {image.valid && image.previewUrl ? (
            <figure className="w-full shrink-0 overflow-hidden rounded-xl border bg-[#F9FAFB] @md/panel:w-48 @md/panel:self-start">
              {/* eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:) */}
              <img src={image.previewUrl} alt="" className="aspect-[4/3] w-full object-cover" />
              <figcaption className="px-3 pt-2 pb-3 text-sm leading-snug">
                <span className="block font-semibold">{fields.title.trim() || "Sin título"}</span>
                {fields.caption.trim() ? (
                  <span className="mt-0.5 line-clamp-3 block text-xs text-muted-foreground">{fields.caption.trim()}</span>
                ) : null}
                <span className="sr-only">(vista previa)</span>
              </figcaption>
            </figure>
          ) : null}
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <Field
              id="gallery-upload-title-input"
              label="Título"
              value={fields.title}
              onChange={(value) => setField("title", value)}
              error={fieldError("title")}
              max={LIMITS.imageTitle}
              placeholder="Por ejemplo, Trabajo en el laboratorio"
            />
            <Field
              id="gallery-upload-caption"
              label="Pie de foto"
              optional
              multiline
              rows={2}
              value={fields.caption}
              onChange={(value) => setField("caption", value)}
              error={fieldError("caption")}
              max={LIMITS.imageCaption}
              help="Describe lo que se ve: también lo escuchan quienes usan lector de pantalla."
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={uploading} focusableWhenDisabled aria-busy={uploading || undefined}>
            {uploading ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Upload aria-hidden="true" />}
            {uploading ? "Subiendo…" : "Subir foto"}
          </Button>
        </div>
      </form>
    </section>
  );
}
