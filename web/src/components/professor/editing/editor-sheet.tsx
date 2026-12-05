"use client";

import { Dialog as SheetPrimitive } from "@base-ui/react/dialog";
import { X, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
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
import { cn } from "@/lib/utils";

type EditorSheetProps = {
  open: boolean;
  /** Pide cerrar; si hay cambios sin guardar primero se confirma. */
  onClose: () => void;
  icon: LucideIcon;
  title: string;
  description: ReactNode;
  /** Hay cambios sin guardar: al cerrar se pregunta antes de descartarlos. */
  dirty?: boolean;
  /** Qué se perdería ("los cambios del banner"). */
  unsavedLabel?: string;
  /** Al descartar se llama antes de cerrar. */
  onDiscard?: () => void;
  initialFocus?: SheetPrimitive.Popup.Props["initialFocus"];
  size?: "md" | "lg";
  children: ReactNode;
};

/**
 * Panel lateral de vidrio para los editores del profesor, con los mismos
 * tokens neutros del módulo de apariencia. En móvil ocupa toda la pantalla.
 * La página sigue visible detrás para ver los cambios en vivo.
 */
export function EditorSheet({
  open,
  onClose,
  icon: Icon,
  title,
  description,
  dirty = false,
  unsavedLabel = "cambios sin guardar",
  onDiscard,
  initialFocus,
  size = "md",
  children,
}: EditorSheetProps) {
  const [confirmClose, setConfirmClose] = useState(false);

  const handleOpenChange = (next: boolean, details: SheetPrimitive.Root.ChangeEventDetails) => {
    if (next) return;
    // Escape ya atendido por un campo o un menú interno.
    if (details.reason === "escape-key" && details.event.defaultPrevented) {
      details.cancel();
      return;
    }
    if (dirty) {
      details.cancel();
      setConfirmClose(true);
      return;
    }
    onClose();
  };

  const discard = () => {
    setConfirmClose(false);
    onDiscard?.();
    onClose();
  };

  return (
    <SheetPrimitive.Root open={open} onOpenChange={handleOpenChange} modal="trap-focus">
      <SheetPrimitive.Portal>
        <SheetPrimitive.Backdrop className="fixed inset-0 z-50 bg-[rgb(17_24_39/0.2)] transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0 sm:bg-[rgb(17_24_39/0.08)]" />
        <SheetPrimitive.Popup
          initialFocus={initialFocus}
          className={cn(
            "appearance-chrome glass-panel @container/panel fixed inset-0 z-50 flex flex-col overflow-hidden outline-none",
            "transition-[translate,opacity] duration-300 ease-out data-ending-style:translate-x-8 data-ending-style:opacity-0 data-starting-style:translate-x-8 data-starting-style:opacity-0",
            "sm:inset-y-3 sm:right-3 sm:left-auto sm:rounded-[1.375rem]",
            size === "lg"
              ? "sm:w-[min(40rem,calc(100vw-1.5rem))] lg:w-[42rem]"
              : "sm:w-[min(33rem,calc(100vw-1.5rem))] lg:w-[34rem]",
          )}
        >
          <div className="flex shrink-0 items-start gap-3 border-b border-black/[0.06] px-4 pt-4 pb-3 sm:px-5 sm:pt-5">
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#1D4ED8] text-white shadow-sm"
            >
              <Icon className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <SheetPrimitive.Title className="text-lg leading-tight font-semibold">{title}</SheetPrimitive.Title>
              <SheetPrimitive.Description className="mt-0.5 text-sm leading-snug text-muted-foreground">
                {description}
              </SheetPrimitive.Description>
            </div>
            <SheetPrimitive.Close
              render={<Button variant="ghost" size="icon" className="-mt-1 -mr-1 shrink-0" />}
              aria-label={`Cerrar: ${title}`}
            >
              <X aria-hidden="true" className="size-5" />
            </SheetPrimitive.Close>
          </div>

          {children}

          <AlertDialog open={confirmClose} onOpenChange={setConfirmClose}>
            <AlertDialogContent className="appearance-chrome data-[size=default]:max-w-[calc(100%-2rem)] data-[size=default]:sm:max-w-[28rem]">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-lg font-semibold">¿Cerrar sin guardar?</AlertDialogTitle>
                <AlertDialogDescription>
                  Tienes {unsavedLabel}. Si cierras ahora se descartan y la página queda como estaba.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Seguir editando</AlertDialogCancel>
                <Button variant="destructive" onClick={discard}>
                  Descartar y cerrar
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </SheetPrimitive.Popup>
      </SheetPrimitive.Portal>
    </SheetPrimitive.Root>
  );
}

/** Zona con desplazamiento del panel. */
export function EditorBody({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5", className)}>
      {children}
    </div>
  );
}

/** Barra inferior fija con las acciones principales. */
export function EditorFooter({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "flex shrink-0 flex-wrap items-center justify-end gap-2 border-t bg-white/75 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-5",
        className,
      )}
    >
      {children}
    </div>
  );
}
