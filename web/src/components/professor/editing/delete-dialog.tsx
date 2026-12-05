"use client";

import { Loader2, Trash2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { notify } from "@/components/professor/appearance/notify";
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
import { ApiError, galleryApi, topicsApi, unitsApi } from "@/lib/api/client";
import type { GalleryImage, Topic, Unit } from "@/lib/api/types";
import { pluralize, toRoman } from "@/lib/utils";

export type DeleteTarget =
  | { kind: "image"; image: GalleryImage }
  | { kind: "unit"; unit: Unit }
  | { kind: "topic"; topic: Topic; unit: Unit };

type DeleteDialogProps = {
  target: DeleteTarget | null;
  /** Unidades actuales en orden, para renumerar las siguientes al borrar una. */
  units: Unit[];
  onClose: () => void;
  onDeleted: (target: DeleteTarget) => void;
  /** El elemento ya no existía: hay que actualizar la página. */
  onStale: () => void;
};

function copy(target: DeleteTarget, units: Unit[]) {
  switch (target.kind) {
    case "image":
      return {
        title: `¿Eliminar la foto «${target.image.title}»?`,
        description: "Se quita de la galería y se borra el archivo. No se puede deshacer.",
        confirm: "Eliminar foto",
      };
    case "unit": {
      const { unit } = target;
      const topics = unit.topics.length;
      const isLast = units[units.length - 1]?.id === unit.id;
      return {
        title: `¿Eliminar la Unidad ${toRoman(unit.number)}?`,
        description: [
          `«${unit.title}» se borra`,
          topics > 0 ? ` junto con ${topics === 1 ? "su tema" : `sus ${pluralize(topics, "tema", "temas")}`}` : "",
          ".",
          isLast ? "" : " Las unidades siguientes cambian de número.",
          " No se puede deshacer.",
        ].join(""),
        confirm: topics > 0 ? "Eliminar unidad y temas" : "Eliminar unidad",
      };
    }
    case "topic": {
      const position = target.unit.topics.findIndex((topic) => topic.id === target.topic.id) + 1;
      return {
        title: `¿Eliminar el tema ${target.unit.number}.${position || "?"}?`,
        description: `«${target.topic.title}» se quita de la Unidad ${toRoman(target.unit.number)}. No se puede deshacer.`,
        confirm: "Eliminar tema",
      };
    }
  }
}

async function remove(target: DeleteTarget, units: Unit[]) {
  switch (target.kind) {
    case "image":
      await galleryApi.remove(target.image.id);
      return;
    case "topic":
      await topicsApi.remove(target.topic.id);
      return;
    case "unit": {
      await unitsApi.remove(target.unit.id);
      // Renumera las que quedan para no dejar huecos (I, II, IV…).
      const rest = units.filter((unit) => unit.id !== target.unit.id).map((unit) => unit.id);
      const needsRenumber = units.findIndex((unit) => unit.id === target.unit.id) < units.length - 1;
      if (rest.length > 0 && needsRenumber) {
        await unitsApi.reorder(rest).catch(() => undefined);
      }
      return;
    }
  }
}

function successMessage(target: DeleteTarget) {
  switch (target.kind) {
    case "image":
      return { title: "Foto eliminada", description: `«${target.image.title}» ya no aparece en la galería.` };
    case "unit":
      return {
        title: "Unidad eliminada",
        description:
          target.unit.topics.length > 0
            ? `«${target.unit.title}» y sus temas se quitaron del contenido.`
            : `«${target.unit.title}» se quitó del contenido.`,
      };
    case "topic":
      return { title: "Tema eliminado", description: `Se quitó de la Unidad ${toRoman(target.unit.number)}.` };
  }
}

/** Confirmación para eliminar una foto, una unidad (con sus temas) o un tema. */
export function DeleteDialog({ target, units, onClose, onDeleted, onStale }: DeleteDialogProps) {
  // Conserva el último contenido para que no desaparezca durante la animación de cierre.
  const [shown, setShown] = useState(target);
  const [deleting, setDeleting] = useState(false);
  if (target && target !== shown) setShown(target);
  const text = shown ? copy(shown, units) : null;

  const handleDelete = async () => {
    if (!shown || deleting) return;
    setDeleting(true);
    try {
      await remove(shown, units);
      notify.success(successMessage(shown).title, { description: successMessage(shown).description });
      onDeleted(shown);
      onClose();
    } catch (error) {
      notify.error("No se pudo eliminar", error);
      if (error instanceof ApiError && error.status === 404) {
        onStale();
        onClose();
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AlertDialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open && !deleting) onClose();
      }}
    >
      <AlertDialogContent className="appearance-chrome data-[size=default]:max-w-[calc(100%-2rem)] data-[size=default]:sm:max-w-[28rem]">
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-[#FEE2E2] text-[#B42318]">
            <Trash2 aria-hidden="true" />
          </AlertDialogMedia>
          <AlertDialogTitle className="text-lg font-semibold">{text?.title}</AlertDialogTitle>
          <AlertDialogDescription>{text?.description}</AlertDialogDescription>
          {shown?.kind === "image" ? (
            <Image
              src={shown.image.url}
              alt=""
              width={192}
              height={144}
              className="mt-2 aspect-[4/3] w-40 rounded-lg object-cover ring-1 ring-black/10 sm:col-start-2"
            />
          ) : null}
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
            {deleting ? "Eliminando…" : text?.confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
