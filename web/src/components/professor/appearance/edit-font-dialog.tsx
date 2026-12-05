"use client";

import { Loader2, Save } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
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
import { Input } from "@/components/ui/input";
import { ApiError, fontsApi } from "@/lib/api/client";
import type { Font, FontUpdate } from "@/lib/api/types";
import { parseSizes, scaleAdvice, toSizeDraft, type SizeDraft } from "@/lib/font-file";
import { DEFAULT_TYPE_SCALE, fontStack } from "@/lib/theme";
import { FontSample } from "./font-sample";
import { Hint } from "./hint";
import { notify } from "./notify";
import { SizeFields } from "./size-fields";

type EditFontDialogProps = {
  font: Font | null;
  onClose: () => void;
  onSaved: (font: Font) => void;
  /** La fuente ya no existe (otra sesión la eliminó). */
  onMissing: () => void;
};

/** Diálogo para cambiar el nombre y los tres tamaños de una tipografía registrada. */
export function EditFontDialog({ font, onClose, onSaved, onMissing }: EditFontDialogProps) {
  // Conserva la última fuente para que el contenido no desaparezca durante la animación de cierre.
  const [shown, setShown] = useState(font);
  if (font && font !== shown) setShown(font);

  return (
    <Dialog
      open={font !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="appearance-chrome @container/panel max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-lg">
        {shown ? (
          <EditFontForm key={shown.id} font={shown} onClose={onClose} onSaved={onSaved} onMissing={onMissing} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function EditFontForm({
  font,
  onClose,
  onSaved,
  onMissing,
}: {
  font: Font;
  onClose: () => void;
  onSaved: (font: Font) => void;
  onMissing: () => void;
}) {
  const id = useId();
  const [name, setName] = useState(font.name);
  const [sizes, setSizes] = useState<SizeDraft>(() =>
    toSizeDraft({ title: font.sizeTitle, subtitle: font.sizeSubtitle, paragraph: font.sizeParagraph }),
  );
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const scale = parseSizes(sizes);
  const advice = scaleAdvice(scale);
  const nameError = attempted && name.trim() === "" ? "Escribe un nombre para la tipografía." : undefined;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    setAttempted(true);
    if (!scale || name.trim() === "") {
      notify.warning("Revisa los datos", { description: "Hay campos marcados en rojo." });
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }

    const changes: FontUpdate = {};
    if (name.trim() !== font.name) changes.name = name.trim();
    if (scale.title !== font.sizeTitle) changes.sizeTitle = scale.title;
    if (scale.subtitle !== font.sizeSubtitle) changes.sizeSubtitle = scale.subtitle;
    if (scale.paragraph !== font.sizeParagraph) changes.sizeParagraph = scale.paragraph;
    if (Object.keys(changes).length === 0) {
      notify.info("No hiciste cambios", { description: `«${font.name}» sigue igual.` });
      onClose();
      return;
    }

    setSaving(true);
    try {
      const updated = await fontsApi.update(font.id, changes);
      onSaved(updated);
      onClose();
    } catch (error) {
      notify.error("No se pudieron guardar los cambios", error);
      if (error instanceof ApiError && error.status === 404) {
        onMissing();
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col">
      <DialogHeader className="gap-1 px-4 pt-4 pb-3 sm:px-5 sm:pt-5">
        <DialogTitle className="text-lg font-semibold">Editar tipografía</DialogTitle>
        <DialogDescription>
          {font.isActive
            ? "Es la tipografía activa: al guardar, el sitio usará los nuevos tamaños."
            : "Los cambios se verán en el sitio cuando actives esta tipografía."}
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-4 px-4 pb-5 sm:px-5">
        <div>
          <label htmlFor={`${id}-name`} className="block text-sm font-semibold">
            Nombre
          </label>
          <Input
            id={`${id}-name`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={60}
            autoComplete="off"
            aria-invalid={nameError ? true : undefined}
            aria-describedby={nameError ? `${id}-name-error` : undefined}
            className="mt-1"
            style={{ fontFamily: fontStack(font.family) }}
          />
          {nameError ? (
            <p id={`${id}-name-error`} className="mt-1 text-sm font-medium text-destructive">
              {nameError}
            </p>
          ) : null}
        </div>

        <SizeFields value={sizes} onChange={setSizes} showAllErrors={attempted} />

        <FontSample
          fontFamily={fontStack(font.family)}
          scale={scale ?? DEFAULT_TYPE_SCALE}
          caption={<>Vista previa de «{name.trim() || font.name}»</>}
        />

        <div aria-live="polite" className="flex flex-col gap-2 empty:hidden">
          {advice.hierarchy ? (
            <Hint tone="warning" title="Ordena los tamaños">
              El título debe ser el más grande y el párrafo el más chico.
            </Hint>
          ) : null}
          {advice.smallParagraph ? (
            <Hint tone="warning" title="Párrafo pequeño">
              Con menos de 16 px cuesta leer, sobre todo en el celular.
            </Hint>
          ) : null}
        </div>
      </div>

      <DialogFooter className="sticky bottom-0 mx-0 mb-0 bg-[#F9FAFB]">
        <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
        <Button type="submit" disabled={saving} focusableWhenDisabled aria-busy={saving || undefined}>
          {saving ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Save aria-hidden="true" />}
          {saving ? "Guardando…" : "Guardar cambios"}
        </Button>
      </DialogFooter>
    </form>
  );
}
