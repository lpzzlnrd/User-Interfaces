"use client";

import { CircleCheck, Loader2, RotateCcw, Save, Sparkles, Undo2 } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { sameColors, type SuggestedPalette } from "@/lib/palettes";
import { COLOR_ROLES, DEFAULT_COLORS, normalizeHex, type ColorRole, type ThemeColors } from "@/lib/theme";
import { ColorRoleField, hexEditError, type HexEdit } from "./color-role-field";
import { COLOR_ROLE_INFO } from "./color-roles";
import { ContrastCheck, type ContrastFix } from "./contrast-check";
import { notify } from "./notify";
import { PaletteSuggestions } from "./palette-suggestions";
import type { ColorDraft } from "./use-color-draft";

const FULL_HEX = /^#?[0-9a-f]{6}$/i;

type ColorsPanelProps = {
  colors: ColorDraft;
  saved: ThemeColors;
  saving: boolean;
  onSave: () => Promise<boolean>;
  onCancel: () => void;
};

type Seed = { color: string; role: ColorRole };

export function ColorsPanel({ colors, saved, saving, onSave, onCancel }: ColorsPanelProps) {
  const { draft, canUndo, apply, undo } = colors;
  const [edits, setEdits] = useState<Partial<Record<ColorRole, HexEdit>>>({});
  const [seed, setSeed] = useState<Seed | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const suggestionsRef = useRef<HTMLHeadingElement>(null);

  const changedRoles = COLOR_ROLES.filter((role) => draft[role] !== saved[role]);
  const dirty = changedRoles.length > 0;
  const saveBlocked = COLOR_ROLES.some((role) => hexEditError(edits[role]));
  const isDefault = sameColors(draft, DEFAULT_COLORS);

  const clearEdits = (roles?: ColorRole[]) =>
    setEdits((current) => {
      if (!roles) return {};
      const next = { ...current };
      for (const role of roles) delete next[role];
      return next;
    });

  // Al cambiar un color aparece el menú de paletas sugeridas a partir de ese color.
  const suggestFrom = (role: ColorRole, color: string) => {
    setSeed({ role, color });
    if (!showSuggestions) {
      setShowSuggestions(true);
      setAnnouncement(
        `Aparecieron paletas sugeridas que combinan con el ${COLOR_ROLE_INFO[role].label.toLowerCase()}, debajo de los colores.`,
      );
    }
  };

  // Desplaza el panel hasta el menú solo si quedó fuera de la vista.
  const revealSuggestions = useCallback(() => {
    requestAnimationFrame(() => {
      const heading = suggestionsRef.current;
      const scroller = scrollRef.current;
      if (!heading || !scroller) return;
      const headingBox = heading.getBoundingClientRect();
      const scrollerBox = scroller.getBoundingClientRect();
      if (headingBox.top >= scrollerBox.top && headingBox.bottom <= scrollerBox.bottom - 120) return;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      scroller.scrollTo({
        top: scroller.scrollTop + headingBox.top - scrollerBox.top - 64,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    });
  }, []);

  const handlePick = (role: ColorRole, value: string) => {
    const hex = normalizeHex(value);
    if (!hex) return;
    apply({ [role]: hex }, `pick:${role}`);
    clearEdits([role]);
    suggestFrom(role, hex);
  };

  const handleHexEdit = (role: ColorRole, text: string) => {
    setEdits((current) => ({ ...current, [role]: { text, showError: false } }));
    if (FULL_HEX.test(text.trim())) {
      const hex = normalizeHex(text);
      if (hex) {
        apply({ [role]: hex }, `hex:${role}`);
        suggestFrom(role, hex);
      }
    }
  };

  const handleHexCommit = (role: ColorRole) => {
    const edit = edits[role];
    if (!edit) return;
    const hex = normalizeHex(edit.text);
    if (!hex) {
      setEdits((current) => ({ ...current, [role]: { text: edit.text, showError: true } }));
      return;
    }
    if (hex !== draft[role]) {
      apply({ [role]: hex }, `hex:${role}`);
      suggestFrom(role, hex);
    }
    clearEdits([role]);
    revealSuggestions();
  };

  const handleReset = (role: ColorRole) => {
    apply({ [role]: DEFAULT_COLORS[role] });
    clearEdits([role]);
    notify.success(`${COLOR_ROLE_INFO[role].label} restablecido`, {
      description: `Volvió a su color original, ${DEFAULT_COLORS[role]}.`,
    });
  };

  const handleApplyPalette = (palette: SuggestedPalette) => {
    if (sameColors(palette.colors, draft)) {
      notify.info(`La paleta «${palette.name}» ya está aplicada`, {
        description: "Guarda los cambios para que la vean tus estudiantes.",
      });
      return;
    }
    apply(palette.colors);
    clearEdits();
    notify.success(`Paleta «${palette.name}» aplicada`, {
      description: "Mírala en el sitio y guarda si te gusta.",
      action: { label: "Deshacer", onClick: () => undo() },
    });
  };

  const handleFix = (fix: ContrastFix) => {
    apply(fix.colors);
    clearEdits(Object.keys(fix.colors) as ColorRole[]);
    notify.success("Contraste corregido", { description: fix.summary });
  };

  const handleUndo = () => {
    undo();
    clearEdits();
    toast.dismiss("deshacer");
    notify.info("Se deshizo el último cambio", { id: "deshacer", duration: 2500 });
  };

  const handleResetAll = () => {
    setConfirmReset(false);
    apply(DEFAULT_COLORS);
    clearEdits();
    notify.success("Volviste a Natural cálida", {
      description: "Guarda los cambios para que el sitio use la paleta original.",
      action: { label: "Deshacer", onClick: () => undo() },
    });
  };

  const handleSave = async () => {
    if (await onSave()) clearEdits();
  };

  const handleCancel = () => {
    onCancel();
    clearEdits();
    notify.info("Cambios descartados", {
      description: "El sitio volvió a los colores guardados.",
      action: { label: "Deshacer", onClick: () => undo() },
    });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        className="@container/panel min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-1 pb-6 [scrollbar-gutter:stable] sm:px-5"
      >
        <div className="flex flex-col gap-4">
          <section aria-labelledby="colores-titulo" className="rounded-2xl border bg-raised shadow-sm">
            <div className="flex flex-wrap items-start gap-x-3 gap-y-1 border-b px-3.5 py-3 sm:px-4">
              <div className="min-w-[12rem] flex-1">
                <h3 id="colores-titulo" className="text-base font-semibold">
                  Colores del sitio
                </h3>
                <p className="mt-0.5 text-[0.8125rem] leading-snug text-muted-foreground">
                  Toca una muestra para elegir un color o escribe su código.
                </p>
              </div>
              <div className="-ml-2 flex items-center gap-1 sm:ml-0">
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button variant="ghost" size="sm" onClick={handleUndo} disabled={!canUndo} />
                    }
                  >
                    <Undo2 aria-hidden="true" />
                    Deshacer
                  </TooltipTrigger>
                  <TooltipContent className="appearance-chrome">Deshacer el último cambio</TooltipContent>
                </Tooltip>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmReset(true)}
                  disabled={isDefault}
                >
                  <RotateCcw aria-hidden="true" />
                  Restablecer todo
                </Button>
              </div>
            </div>
            <div className="divide-y">
              {COLOR_ROLES.map((role) => (
                <ColorRoleField
                  key={role}
                  role={role}
                  value={draft[role]}
                  savedValue={saved[role]}
                  defaultValue={DEFAULT_COLORS[role]}
                  edit={edits[role]}
                  onPick={handlePick}
                  onHexEdit={handleHexEdit}
                  onHexCommit={handleHexCommit}
                  onHexCancel={(target) => clearEdits([target])}
                  onPickEnd={revealSuggestions}
                  onReset={handleReset}
                />
              ))}
            </div>
          </section>

          {showSuggestions ? (
            <PaletteSuggestions
              seed={seed ?? { role: "primary", color: draft.primary }}
              draft={draft}
              onApply={handleApplyPalette}
              onClose={() => setShowSuggestions(false)}
              headingRef={suggestionsRef}
            />
          ) : (
            <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-[#C4C9D2] bg-raised/70 px-3.5 py-3 sm:flex-row sm:items-center sm:px-4">
              <span
                aria-hidden="true"
                className="hidden size-9 shrink-0 place-items-center rounded-xl bg-[#FEF3C7] text-[#92400E] sm:grid"
              >
                <Sparkles className="size-4.5" />
              </span>
              <p className="min-w-0 flex-1 text-sm leading-snug text-muted-foreground">
                <strong className="font-semibold text-foreground">Paletas sugeridas.</strong> Cambia cualquier
                color y te propondremos paletas que combinan con él.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="self-start sm:self-center"
                onClick={() => {
                  setShowSuggestions(true);
                  revealSuggestions();
                }}
              >
                <Sparkles aria-hidden="true" />
                Ver paletas
              </Button>
            </div>
          )}

          <ContrastCheck colors={draft} onFix={handleFix} />
        </div>
        <p aria-live="polite" className="sr-only">
          {announcement}
        </p>
      </div>

      <div className="shrink-0 border-t bg-white/75 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="mr-auto flex min-w-0 basis-full items-center gap-2 text-sm sm:basis-auto">
            {saveBlocked ? (
              <span className="font-medium text-destructive">Corrige el código marcado en rojo para guardar.</span>
            ) : dirty ? (
              <>
                <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-[#D97706]" />
                <span className="font-medium">
                  {changedRoles.length === 1
                    ? "1 color sin guardar"
                    : `${changedRoles.length} colores sin guardar`}
                </span>
              </>
            ) : (
              <>
                <CircleCheck aria-hidden="true" className="size-4 shrink-0 text-[#15803D]" />
                <span className="text-muted-foreground">Los colores están guardados</span>
              </>
            )}
          </p>
          <Button variant="outline" onClick={handleCancel} disabled={!dirty || saving} className="flex-1 sm:flex-none">
            Cancelar
          </Button>
          <Button
            onClick={handleSave}
            disabled={!dirty || saving || saveBlocked}
            aria-busy={saving || undefined}
            className="flex-1 sm:flex-none"
          >
            {saving ? (
              <Loader2 aria-hidden="true" className="animate-spin" />
            ) : (
              <Save aria-hidden="true" />
            )}
            {saving ? "Guardando…" : "Guardar colores"}
          </Button>
        </div>
      </div>

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent className="appearance-chrome">
          <AlertDialogHeader>
            <AlertDialogTitle>¿Volver a la paleta Natural cálida?</AlertDialogTitle>
            <AlertDialogDescription>
              Los cinco colores vuelven a los originales del sitio. Podrás revisar el resultado y deshacerlo antes
              de guardar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <Button onClick={handleResetAll}>
              <RotateCcw aria-hidden="true" />
              Restablecer colores
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
