"use client";

import { Loader2, RefreshCw, Type } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ApiError, fontsApi } from "@/lib/api/client";
import type { Font } from "@/lib/api/types";
import { MAX_FONTS } from "@/lib/font-file";
import { DeleteFontDialog } from "./delete-font-dialog";
import { EditFontDialog } from "./edit-font-dialog";
import { FontForm } from "./font-form";
import { FontsTable, radioId } from "./fonts-table";
import { Hint } from "./hint";
import { notify } from "./notify";

type TypographyPanelProps = {
  fonts: Font[];
  loadError: boolean;
  reloading: boolean;
  onReload: () => void;
  onFontsChange: (update: (fonts: Font[]) => Font[]) => void;
  /** Cambió la fuente activa o sus tamaños: el sitio se actualiza al instante. */
  onSiteFontChange: (font: Font) => void;
  onFormDirtyChange: (dirty: boolean) => void;
  /** Cambia para vaciar el formulario (al descartar cambios). */
  formKey: number;
};

export function TypographyPanel({
  fonts,
  loadError,
  reloading,
  onReload,
  onFontsChange,
  onSiteFontChange,
  onFormDirtyChange,
  formKey,
}: TypographyPanelProps) {
  const [activatingId, setActivatingId] = useState<number | null>(null);
  const [pendingActiveId, setPendingActiveId] = useState<number | null>(null);
  const [highlightId, setHighlightId] = useState<number | null>(null);
  const [editing, setEditing] = useState<Font | null>(null);
  const [deleting, setDeleting] = useState<Font | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const activeFont = fonts.find((font) => font.isActive) ?? null;
  const activeId = pendingActiveId ?? activeFont?.id ?? null;

  const focusRadio = (font: Font) =>
    requestAnimationFrame(() => {
      const radio = document.getElementById(radioId(font));
      if (!radio) return;
      radio.scrollIntoView({ block: "nearest" });
      radio.focus();
    });

  const activate = async (font: Font, previous: Font | null = activeFont) => {
    if (font.isActive || activatingId !== null) return;
    setActivatingId(font.id);
    setPendingActiveId(font.id);
    try {
      const updated = await fontsApi.activate(font.id);
      onFontsChange((list) =>
        list.map((item) => (item.id === updated.id ? updated : { ...item, isActive: false })),
      );
      onSiteFontChange(updated);
      notify.success(`Ahora el sitio usa ${updated.name}`, {
        description: "Títulos, subtítulos y párrafos ya cambiaron.",
        action: previous
          ? { label: "Deshacer", onClick: () => void activate({ ...previous, isActive: false }, null) }
          : undefined,
      });
    } catch (error) {
      notify.error("No se pudo activar la tipografía", error);
      if (error instanceof ApiError && error.status === 404) onReload();
    } finally {
      setActivatingId(null);
      setPendingActiveId(null);
    }
  };

  const handleCreated = (font: Font) => {
    onFontsChange((list) => [...list.filter((item) => item.id !== font.id), font]);
    setHighlightId(font.id);
    if (font.isActive) {
      onSiteFontChange(font);
      notify.success(`Tipografía «${font.name}» registrada`, {
        description: "Es la primera, así que ya se usa en todo el sitio.",
      });
    } else {
      notify.success(`Tipografía «${font.name}» registrada`, {
        description: "Márcala como activa en la tabla para usarla en el sitio.",
        action: { label: "Activar ahora", onClick: () => void activate(font) },
      });
    }
    focusRadio(font);
  };

  const handleSaved = (font: Font) => {
    onFontsChange((list) => list.map((item) => (item.id === font.id ? font : item)));
    if (font.isActive) onSiteFontChange(font);
    notify.success("Cambios guardados", {
      description: font.isActive
        ? `El sitio ya usa los nuevos tamaños de ${font.name}.`
        : `«${font.name}» quedó actualizada.`,
    });
  };

  const handleDeleted = (font: Font) => {
    const left = fonts.filter((item) => item.id !== font.id).length;
    onFontsChange((list) => list.filter((item) => item.id !== font.id));
    notify.success(`Tipografía «${font.name}» eliminada`, {
      description: `Quedan ${left} de ${MAX_FONTS}. Ya puedes registrar otra.`,
    });
  };

  return (
    <div className="@container/panel min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-1 pb-6 [scrollbar-gutter:stable] sm:px-5">
      <div className="flex flex-col gap-4">
        <section aria-labelledby="tipografias-titulo" className="overflow-hidden rounded-2xl border bg-raised shadow-sm">
          <div className="flex items-start gap-3 border-b px-3.5 py-3 sm:px-4">
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#E0E7FF] text-[#3730A3]"
            >
              <Type className="size-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <h3 id="tipografias-titulo" ref={headingRef} tabIndex={-1} className="text-base font-semibold outline-none">
                Tipografías registradas{" "}
                <span className="font-normal text-muted-foreground">
                  ({fonts.length} de {MAX_FONTS})
                </span>
              </h3>
              <p className="mt-0.5 text-[0.8125rem] leading-snug text-muted-foreground">
                Marca la activa: es la única que usa todo el sitio, en títulos, subtítulos y párrafos.
              </p>
            </div>
          </div>

          {loadError ? (
            <div className="p-3.5 sm:p-4">
              <Hint
                tone="danger"
                title="No pudimos cargar las tipografías"
                action={
                  <Button variant="outline" size="sm" className="bg-white" onClick={onReload} disabled={reloading}>
                    {reloading ? (
                      <Loader2 aria-hidden="true" className="animate-spin" />
                    ) : (
                      <RefreshCw aria-hidden="true" />
                    )}
                    Reintentar
                  </Button>
                }
              >
                Revisa tu conexión y vuelve a intentarlo.
              </Hint>
            </div>
          ) : fonts.length === 0 ? (
            <p className="px-3.5 py-6 text-center text-sm text-muted-foreground sm:px-4">
              Aún no hay tipografías. Registra la primera abajo: se activará sola.
            </p>
          ) : (
            <FontsTable
              fonts={fonts}
              activeId={activeId}
              activatingId={activatingId}
              highlightId={highlightId}
              onActivate={(font) => void activate(font)}
              onEdit={setEditing}
              onDelete={setDeleting}
            />
          )}
        </section>

        <FontForm
          key={formKey}
          registeredCount={fonts.length}
          onCreated={handleCreated}
          onDirtyChange={onFormDirtyChange}
        />
      </div>

      <EditFontDialog
        font={editing}
        onClose={() => setEditing(null)}
        onSaved={handleSaved}
        onMissing={onReload}
      />
      <DeleteFontDialog
        font={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={handleDeleted}
        onStale={onReload}
        finalFocus={headingRef}
      />
    </div>
  );
}
