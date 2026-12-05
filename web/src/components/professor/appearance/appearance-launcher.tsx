"use client";

import { Dialog as SheetPrimitive } from "@base-ui/react/dialog";
import { Tabs } from "@base-ui/react/tabs";
import { Palette, Settings, Type, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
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
import { fontsApi, settingsApi } from "@/lib/api/client";
import type { Font } from "@/lib/api/types";
import { MIN_TEXT_CONTRAST, sameColors } from "@/lib/palettes";
import {
  DEFAULT_COLORS,
  colorVariables,
  contrastRatio,
  fontFaceRule,
  themeVariables,
  typographyVariables,
  type ThemeColors,
} from "@/lib/theme";
import { applyThemeVariables, clearThemeVariables } from "@/lib/theme-dom";
import { cn } from "@/lib/utils";
import { ColorsPanel } from "./colors-panel";
import { contrastPairs } from "./contrast-check";
import { notify } from "./notify";
import { TypographyPanel } from "./typography-panel";
import { useColorDraft } from "./use-color-draft";

type AppearanceLauncherProps = {
  /** Colores guardados (los que ve todo el sitio). */
  colors: ThemeColors;
  /** Tipografías registradas; null si la API no respondió. */
  fonts: Font[] | null;
};

type TabId = "colores" | "tipografia";

// Variables que la vista previa puede escribir en <html>; al cerrar se quitan todas.
const PREVIEW_VARIABLES = Object.keys(themeVariables(DEFAULT_COLORS));

const tabClass =
  "flex h-10 min-w-0 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 text-[0.95rem] font-semibold text-[#4B5563] transition-[background-color,color,box-shadow] duration-150 outline-none hover:text-[#111827] focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-ring data-active:bg-white data-active:text-[#111827] data-active:shadow-sm data-active:ring-1 data-active:ring-black/5";

/**
 * Botón "Apariencia" del header del profesor y panel lateral con las pestañas
 * Colores y Tipografía. Mientras el panel está abierto los cambios se ven en
 * todo el sitio (variables CSS en <html>); al cerrar se vuelve a lo guardado.
 */
export function AppearanceLauncher({ colors: serverColors, fonts: serverFonts }: AppearanceLauncherProps) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<TabId>("colores");
  const [confirmClose, setConfirmClose] = useState(false);

  const colors = useColorDraft(serverColors);
  const [saved, setSaved] = useState(serverColors);
  const [savingColors, setSavingColors] = useState(false);

  const [fonts, setFonts] = useState<Font[]>(serverFonts ?? []);
  const [fontsError, setFontsError] = useState(serverFonts === null);
  const [reloadingFonts, setReloadingFonts] = useState(false);
  const [formDirty, setFormDirty] = useState(false);
  const [formKey, setFormKey] = useState(0);

  // Con el panel cerrado, los datos del servidor (tras router.refresh) mandan.
  const [lastServer, setLastServer] = useState({ colors: serverColors, fonts: serverFonts });
  if (!open && (lastServer.colors !== serverColors || lastServer.fonts !== serverFonts)) {
    setLastServer({ colors: serverColors, fonts: serverFonts });
    if (!sameColors(serverColors, saved)) {
      setSaved(serverColors);
      colors.reset(serverColors);
    }
    if (serverFonts) {
      setFonts(serverFonts);
      setFontsError(false);
    }
  }

  const colorsDirty = !sameColors(colors.draft, saved);
  const changedColors = (Object.keys(saved) as (keyof ThemeColors)[]).filter(
    (role) => colors.draft[role] !== saved[role],
  ).length;

  /* Vista previa en vivo */

  useEffect(() => {
    if (open) applyThemeVariables(colorVariables(colors.draft));
  }, [open, colors.draft]);

  // Se limpia cuando el panel está cerrado y el layout ya trae lo guardado.
  useEffect(() => {
    if (!open && !refreshing) clearThemeVariables(PREVIEW_VARIABLES);
  }, [open, refreshing]);

  useEffect(() => () => clearThemeVariables(PREVIEW_VARIABLES), []);

  const refresh = useCallback(() => startRefresh(() => router.refresh()), [router]);

  const handleSiteFontChange = useCallback(
    (font: Font) => {
      applyThemeVariables(
        typographyVariables(font.family, {
          title: font.sizeTitle,
          subtitle: font.sizeSubtitle,
          paragraph: font.sizeParagraph,
        }),
      );
      refresh();
    },
    [refresh],
  );

  // @font-face de todas las tipografías registradas mientras el panel está abierto.
  const fontFaces = useMemo(
    () =>
      fonts
        .map((font) => fontFaceRule(font))
        .join("")
        .replace(/</g, "\\3C "),
    [fonts],
  );

  /* Colores */

  const saveColors = async (): Promise<boolean> => {
    setSavingColors(true);
    try {
      const result = await settingsApi.updateColors(colors.draft);
      setSaved(result.colors);
      const low = contrastPairs(result.colors).filter(
        (pair) => contrastRatio(pair.foreground, pair.background) < MIN_TEXT_CONTRAST,
      ).length;
      if (low > 0) {
        notify.warning("Colores guardados, pero algo se lee con dificultad", {
          description: `Revisa «¿Se lee bien?»: ${low === 1 ? "hay 1 combinación" : `hay ${low} combinaciones`} con contraste bajo. «Corregir» lo ajusta por ti.`,
        });
      } else {
        notify.success("Colores guardados", { description: "Tus estudiantes ya ven la nueva paleta." });
      }
      refresh();
      return true;
    } catch (error) {
      notify.error("No se pudieron guardar los colores", error);
      return false;
    } finally {
      setSavingColors(false);
    }
  };

  /* Tipografías */

  const reloadFonts = useCallback(async () => {
    setReloadingFonts(true);
    try {
      setFonts(await fontsApi.list());
      setFontsError(false);
    } catch (error) {
      setFontsError(true);
      notify.error("No pudimos cargar las tipografías", error);
    } finally {
      setReloadingFonts(false);
    }
  }, []);

  /* Abrir y cerrar */

  const close = () => {
    setConfirmClose(false);
    setOpen(false);
  };

  const discardAndClose = () => {
    colors.reset(saved);
    setFormKey((key) => key + 1);
    setFormDirty(false);
    close();
  };

  const saveAndClose = async () => {
    if (await saveColors()) close();
  };

  const handleOpenChange = (next: boolean, details: SheetPrimitive.Root.ChangeEventDetails) => {
    if (next) {
      setOpen(true);
      if (fontsError) void reloadFonts();
      return;
    }
    // Escape ya atendido por un campo (por ejemplo, revertir un código hexadecimal).
    if (details.reason === "escape-key" && details.event.defaultPrevented) {
      details.cancel();
      return;
    }
    if (colorsDirty || formDirty) {
      details.cancel();
      setConfirmClose(true);
      return;
    }
    setOpen(false);
  };

  const unsavedSummary = [
    colorsDirty ? (changedColors === 1 ? "1 color sin guardar" : `${changedColors} colores sin guardar`) : null,
    formDirty ? "una tipografía sin registrar" : null,
  ]
    .filter(Boolean)
    .join(" y ");

  return (
    <SheetPrimitive.Root open={open} onOpenChange={handleOpenChange} modal="trap-focus">
      <Tooltip>
        <TooltipTrigger
          render={
            <SheetPrimitive.Trigger
              render={
                <Button
                  variant="outline"
                  aria-label="Apariencia del sitio"
                  className="size-11 rounded-full border-[color-mix(in_oklab,var(--theme-text)_22%,transparent)] bg-raised/60 px-0 sm:w-auto sm:px-4"
                />
              }
            />
          }
        >
          <Settings aria-hidden="true" className="size-5" />
          <span className="hidden sm:inline">Apariencia</span>
        </TooltipTrigger>
        <TooltipContent side="bottom">Colores y tipografía del sitio</TooltipContent>
      </Tooltip>

      {(open || refreshing) && fontFaces ? <style dangerouslySetInnerHTML={{ __html: fontFaces }} /> : null}

      <SheetPrimitive.Portal>
        <SheetPrimitive.Backdrop className="fixed inset-0 z-50 bg-[rgb(17_24_39/0.2)] transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 sm:bg-[rgb(17_24_39/0.06)]" />
        <SheetPrimitive.Popup
          className={cn(
            "appearance-chrome glass-panel fixed inset-0 z-50 flex flex-col overflow-hidden outline-none",
            "transition-[translate,opacity] duration-300 ease-out data-ending-style:translate-x-8 data-ending-style:opacity-0 data-starting-style:translate-x-8 data-starting-style:opacity-0",
            "sm:inset-y-3 sm:right-3 sm:left-auto sm:w-[min(35rem,calc(100vw-1.5rem))] sm:rounded-[1.375rem] lg:w-[37.5rem]",
          )}
        >
          <div className="flex shrink-0 items-start gap-3 px-4 pt-4 pb-3 sm:px-5 sm:pt-5">
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#4D5B23] text-white shadow-sm"
            >
              <Settings className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <SheetPrimitive.Title className="text-lg leading-tight font-semibold">
                Apariencia del sitio
              </SheetPrimitive.Title>
              <SheetPrimitive.Description className="mt-0.5 text-sm leading-snug text-muted-foreground">
                Cada cambio se ve en el sitio al instante. Tus estudiantes lo verán cuando guardes.
              </SheetPrimitive.Description>
            </div>
            <SheetPrimitive.Close
              render={<Button variant="ghost" size="icon" className="-mt-1 -mr-1 shrink-0" />}
              aria-label="Cerrar el panel de apariencia"
            >
              <X aria-hidden="true" className="size-5" />
            </SheetPrimitive.Close>
          </div>

          <Tabs.Root
            value={tab}
            onValueChange={(value) => setTab(value as TabId)}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="shrink-0 px-4 pb-3 sm:px-5">
              <Tabs.List
                aria-label="Qué quieres cambiar"
                className="grid grid-cols-2 gap-1 rounded-xl bg-[#E5E7EB]/80 p-1"
              >
                <Tabs.Tab value="colores" className={tabClass}>
                  <Palette aria-hidden="true" className="size-4.5 shrink-0" />
                  Colores
                  {colorsDirty ? (
                    <>
                      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-[#D97706]" />
                      <span className="sr-only">(cambios sin guardar)</span>
                    </>
                  ) : null}
                </Tabs.Tab>
                <Tabs.Tab value="tipografia" className={tabClass}>
                  <Type aria-hidden="true" className="size-4.5 shrink-0" />
                  Tipografía
                </Tabs.Tab>
              </Tabs.List>
            </div>

            <Tabs.Panel value="colores" keepMounted className="flex min-h-0 flex-1 flex-col outline-none">
              <ColorsPanel
                colors={colors}
                saved={saved}
                saving={savingColors}
                onSave={saveColors}
                onCancel={() => colors.apply(saved)}
              />
            </Tabs.Panel>
            <Tabs.Panel value="tipografia" keepMounted className="flex min-h-0 flex-1 flex-col outline-none">
              <TypographyPanel
                fonts={fonts}
                loadError={fontsError}
                reloading={reloadingFonts}
                onReload={() => void reloadFonts()}
                onFontsChange={setFonts}
                onSiteFontChange={handleSiteFontChange}
                onFormDirtyChange={setFormDirty}
                formKey={formKey}
              />
            </Tabs.Panel>
          </Tabs.Root>

          <AlertDialog open={confirmClose} onOpenChange={setConfirmClose}>
            <AlertDialogContent className="appearance-chrome data-[size=default]:max-w-[calc(100%-2rem)] data-[size=default]:sm:max-w-[30rem]">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-lg font-semibold">¿Cerrar sin guardar?</AlertDialogTitle>
                <AlertDialogDescription>
                  Tienes {unsavedSummary}. Si cierras ahora se descartan y el sitio vuelve a como estaba.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Seguir editando</AlertDialogCancel>
                <Button variant="outline" onClick={discardAndClose}>
                  Descartar y cerrar
                </Button>
                {colorsDirty && !formDirty ? (
                  <Button onClick={saveAndClose} disabled={savingColors} focusableWhenDisabled>
                    Guardar y cerrar
                  </Button>
                ) : null}
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </SheetPrimitive.Popup>
      </SheetPrimitive.Portal>

    </SheetPrimitive.Root>
  );
}
