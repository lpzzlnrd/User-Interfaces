"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useState, type RefObject } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ApiError, fontsApi } from "@/lib/api/client";
import type { Font } from "@/lib/api/types";
import { notify } from "./notify";

type DeleteFontDialogProps = {
  font: Font | null;
  onClose: () => void;
  onDeleted: (font: Font) => void;
  /** La lista quedó desactualizada (por ejemplo, la fuente ya no existe). */
  onStale: () => void;
  /** Dónde dejar el foco al cerrar, ya que el botón de la fila desaparece. */
  finalFocus: RefObject<HTMLElement | null>;
};

/** Confirmación para eliminar una tipografía que no está activa. */
export function DeleteFontDialog({ font, onClose, onDeleted, onStale, finalFocus }: DeleteFontDialogProps) {
  const [shown, setShown] = useState(font);
  const [deleting, setDeleting] = useState(false);
  if (font && font !== shown) setShown(font);

  const handleDelete = async () => {
    if (!shown || deleting) return;
    setDeleting(true);
    try {
      await fontsApi.remove(shown.id);
      onDeleted(shown);
      onClose();
    } catch (error) {
      notify.error("No se pudo eliminar la tipografía", error);
      if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
        onStale();
        onClose();
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AlertDialog
      open={font !== null}
      onOpenChange={(open) => {
        if (!open && !deleting) onClose();
      }}
    >
      <AlertDialogContent className="appearance-chrome" finalFocus={finalFocus}>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-[#FEE2E2] text-[#B42318]">
            <Trash2 aria-hidden="true" />
          </AlertDialogMedia>
          <AlertDialogTitle className="text-lg font-semibold">
            ¿Eliminar «{shown?.name}»?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Se borra el archivo de la tipografía y deja un lugar libre para registrar otra. El sitio no cambia
            porque no es la tipografía activa. No se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Conservar</AlertDialogCancel>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={deleting}
            focusableWhenDisabled
            aria-busy={deleting || undefined}
          >
            {deleting ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Trash2 aria-hidden="true" />}
            {deleting ? "Eliminando…" : "Eliminar"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
