"use client";

import { CircleCheck, Loader2, Plus, TriangleAlert, Upload } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, fontsApi } from "@/lib/api/client";
import type { Font } from "@/lib/api/types";
import {
  MAX_FONTS,
  checkFontFile,
  looksSansSerif,
  parseSizes,
  scaleAdvice,
  suggestFontName,
  toSizeDraft,
  type FontFileCheck,
  type SizeDraft,
  type SizeKey,
} from "@/lib/font-file";
import { DEFAULT_TYPE_SCALE } from "@/lib/theme";
import { FontDropzone } from "./font-dropzone";
import { FontSample } from "./font-sample";
import { Hint } from "./hint";
import { notify } from "./notify";
import { SizeFields } from "./size-fields";
import { useLocalFont } from "./use-local-font";

type FontFormProps = {
  registeredCount: number;
  onCreated: (font: Font) => void;
  onDirtyChange: (dirty: boolean) => void;
};

type ServerErrors = Partial<Record<"name" | "file" | SizeKey, string>>;

const SERVER_FIELD: Record<string, keyof ServerErrors> = {
  name: "name",
  file: "file",
  sizeTitle: "title",
  sizeSubtitle: "subtitle",
  sizeParagraph: "paragraph",
};

const sentence = (text: string) => (/[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);

/** Formulario "Registrar tipografía": archivo, nombre, tres tamaños y vista previa en vivo. */
export function FontForm({ registeredCount, onCreated, onDirtyChange }: FontFormProps) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [check, setCheck] = useState<FontFileCheck | null>(null);
  const [name, setName] = useState("");
  const [nameEdited, setNameEdited] = useState(false);
  const [sizes, setSizes] = useState<SizeDraft>(() => toSizeDraft(DEFAULT_TYPE_SCALE));
  const [attempted, setAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState<ServerErrors>({});

  const full = registeredCount >= MAX_FONTS;
  const remaining = Math.max(0, MAX_FONTS - registeredCount);
  const validFile = file && check?.ok ? file : null;
  const local = useLocalFont(validFile);
  const scale = parseSizes(sizes);
  const advice = scaleAdvice(scale);
  const dirty = file !== null || name.trim() !== "";
  const looksSans = looksSansSerif(name) || (file ? looksSansSerif(file.name) : false);

  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  // Errores en lenguaje llano; los de archivo se muestran apenas se elige uno.
  const fileError =
    check && !check.ok
      ? check.message
      : local.status === "error"
        ? "No pudimos abrir este archivo como tipografía. Puede estar dañado: descárgalo de nuevo o prueba con otro."
        : serverErrors.file
          ? sentence(serverErrors.file)
          : attempted && !file
            ? "Elige el archivo de la tipografía."
            : undefined;
  const nameError =
    attempted && name.trim() === ""
      ? "Escribe un nombre para reconocerla en la tabla."
      : serverErrors.name
        ? sentence(serverErrors.name)
        : undefined;

  const reset = () => {
    setFile(null);
    setCheck(null);
    setName("");
    setNameEdited(false);
    setSizes(toSizeDraft(DEFAULT_TYPE_SCALE));
    setAttempted(false);
    setServerErrors({});
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleSelect = async (selected: File) => {
    setFile(selected);
    setCheck(null);
    setServerErrors((current) => ({ ...current, file: undefined }));
    const result = await checkFontFile(selected);
    setCheck(result);
    if (!result.ok) {
      notify.warning("Ese archivo no sirve", { description: result.message });
      return;
    }
    if (!nameEdited || name.trim() === "") {
      setName(suggestFontName(selected.name));
      setNameEdited(false);
    }
  };

  const handleClear = () => {
    setFile(null);
    setCheck(null);
    if (fileRef.current) fileRef.current.value = "";
    if (!nameEdited) setName("");
    fileRef.current?.focus();
  };

  const focusFirstInvalid = () =>
    requestAnimationFrame(() => {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || full) return;
    setAttempted(true);
    setServerErrors({});

    if (local.status === "loading" || (file && !check)) {
      notify.info("Espera un momento", { description: "Todavía estamos leyendo el archivo." });
      return;
    }
    if (!file || !check?.ok || local.status === "error" || name.trim() === "" || !scale) {
      notify.warning("Revisa el formulario", {
        description: "Hay campos marcados en rojo. Corrígelos y vuelve a intentarlo.",
      });
      focusFirstInvalid();
      return;
    }

    const form = new FormData();
    form.append("name", name.trim());
    form.append("sizeTitle", String(scale.title));
    form.append("sizeSubtitle", String(scale.subtitle));
    form.append("sizeParagraph", String(scale.paragraph));
    form.append("file", file);

    setSubmitting(true);
    try {
      const font = await fontsApi.create(form);
      reset();
      onCreated(font);
    } catch (error) {
      if (error instanceof ApiError && error.fields) {
        const mapped: ServerErrors = {};
        for (const [field, message] of Object.entries(error.fields)) {
          const key = SERVER_FIELD[field];
          if (key) mapped[key] = message;
        }
        setServerErrors(mapped);
        focusFirstInvalid();
      }
      notify.error("No se pudo registrar la tipografía", error);
    } finally {
      setSubmitting(false);
    }
  };

  const sizeServerErrors: Partial<Record<SizeKey, string>> = {
    title: serverErrors.title,
    subtitle: serverErrors.subtitle,
    paragraph: serverErrors.paragraph,
  };

  return (
    <section aria-labelledby={`${id}-title`} className="rounded-2xl border bg-raised shadow-sm">
      <div className="flex items-start gap-3 border-b px-3.5 py-3 sm:px-4">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#ECEFE3] text-primary"
        >
          <Upload className="size-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id={`${id}-title`} className="text-base font-semibold">
            Registrar tipografía
          </h3>
          <p className="mt-0.5 text-[0.8125rem] leading-snug text-muted-foreground">
            {full
              ? "Llegaste al máximo de 3 tipografías."
              : `Sube una fuente desde tu equipo. Puedes registrar ${remaining === 1 ? "1 más" : `${remaining} más`}.`}
          </p>
        </div>
      </div>

      <form ref={formRef} noValidate onSubmit={handleSubmit} className="px-3.5 py-4 sm:px-4">
        {full ? (
          <Hint tone="warning" title="Ya hay 3 tipografías registradas" className="mb-4">
            Es el máximo para mantener el sitio simple. Elimina una que no uses (que no sea la activa) para
            registrar otra.
          </Hint>
        ) : null}

        <fieldset disabled={full} className="min-w-0">
          <legend className="sr-only">Datos de la nueva tipografía</legend>
          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor={`${id}-file`} className="block text-sm font-semibold">
                Archivo de la tipografía
              </label>
              <FontDropzone
                id={`${id}-file`}
                inputRef={fileRef}
                file={file}
                format={check?.ok ? check.format : null}
                invalid={Boolean(fileError)}
                disabled={full}
                describedBy={`${id}-file-help`}
                onSelect={handleSelect}
                onClear={handleClear}
              />
              <p
                id={`${id}-file-help`}
                role={fileError ? "alert" : undefined}
                className={
                  fileError
                    ? "mt-1.5 text-sm leading-snug font-medium text-destructive"
                    : "mt-1.5 text-xs leading-snug text-muted-foreground"
                }
              >
                {fileError ??
                  "Formatos .ttf, .otf, .woff o .woff2 de hasta 5 MB. Para textos largos conviene una fuente con serifa, como Lora o Merriweather."}
              </p>
            </div>

            <div>
              <label htmlFor={`${id}-name`} className="block text-sm font-semibold">
                Nombre
              </label>
              <Input
                id={`${id}-name`}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setNameEdited(true);
                  setServerErrors((current) => ({ ...current, name: undefined }));
                }}
                maxLength={60}
                autoComplete="off"
                placeholder="Por ejemplo, Merriweather"
                aria-invalid={nameError ? true : undefined}
                aria-describedby={`${id}-name-help`}
                className="mt-1"
              />
              <p
                id={`${id}-name-help`}
                className={
                  nameError
                    ? "mt-1 text-sm leading-snug font-medium text-destructive"
                    : "mt-1 text-xs leading-snug text-muted-foreground"
                }
              >
                {nameError ?? "Así aparecerá en la tabla. Lo completamos a partir del archivo; puedes cambiarlo."}
              </p>
            </div>

            <SizeFields value={sizes} onChange={setSizes} showAllErrors={attempted} serverErrors={sizeServerErrors} />

            <FontSample
              fontFamily={local.fontFamily}
              scale={scale ?? DEFAULT_TYPE_SCALE}
              caption={<PreviewCaption status={local.status} name={name.trim()} />}
            />

            <div aria-live="polite" className="flex flex-col gap-2 empty:hidden">
              {advice.hierarchy ? (
                <Hint
                  tone="warning"
                  title="Ordena los tamaños"
                  action={
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="bg-white"
                      onClick={() => setSizes(toSizeDraft(DEFAULT_TYPE_SCALE))}
                    >
                      Usar 56, 22 y 17
                    </Button>
                  }
                >
                  El título debe ser el más grande y el párrafo el más chico, así se entiende qué es más
                  importante.
                </Hint>
              ) : null}
              {advice.smallParagraph ? (
                <Hint
                  tone="warning"
                  title="Párrafo pequeño"
                  action={
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="bg-white"
                      onClick={() => setSizes({ ...sizes, paragraph: "16" })}
                    >
                      Usar 16 px
                    </Button>
                  }
                >
                  Con menos de 16 px cuesta leer, sobre todo en el celular.
                </Hint>
              ) : null}
              {looksSans && local.status !== "error" ? (
                <Hint tone="info" title="Sugerencia: una fuente con serifa para los textos">
                  {name.trim() ? `«${name.trim()}»` : "Esta fuente"} parece no tener serifas. Para párrafos largos se
                  recomienda una con serifa, como Lora o Merriweather: guía la vista y se lee con más comodidad.
                </Hint>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                type="submit"
                disabled={submitting}
                focusableWhenDisabled
                aria-busy={submitting || undefined}
                className="flex-1 sm:flex-none"
              >
                {submitting ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Plus aria-hidden="true" />}
                {submitting ? "Registrando…" : "Registrar tipografía"}
              </Button>
              {dirty ? (
                <Button type="button" variant="ghost" onClick={reset} disabled={submitting}>
                  Limpiar
                </Button>
              ) : null}
            </div>
          </div>
        </fieldset>
      </form>
    </section>
  );
}

function PreviewCaption({ status, name }: { status: ReturnType<typeof useLocalFont>["status"]; name: string }) {
  switch (status) {
    case "loading":
      return (
        <>
          <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
          Cargando la tipografía…
        </>
      );
    case "ready":
      return (
        <>
          <CircleCheck aria-hidden="true" className="size-3.5 text-[#15803D]" />
          Vista previa {name ? `de «${name}»` : "de tu archivo"}
        </>
      );
    case "error":
      return (
        <>
          <TriangleAlert aria-hidden="true" className="size-3.5 text-destructive" />
          No se pudo mostrar la vista previa
        </>
      );
    default:
      return <>Vista previa con la tipografía actual. Elige un archivo para ver la tuya.</>;
  }
}
