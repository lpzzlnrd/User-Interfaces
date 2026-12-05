"use client";

import { ArrowDown, ArrowUp, Ellipsis, Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { GalleryImage, Topic, Unit } from "@/lib/api/types";
import { toRoman } from "@/lib/utils";

const mediaButton =
  "grid size-10 cursor-pointer place-items-center rounded-full text-white transition-colors hover:bg-white/20 focus-visible:outline-offset-0";

/** Acciones rápidas sobre una foto de la galería (modo edición). */
export function ImageQuickActions({
  image,
  onEdit,
  onDelete,
}: {
  image: GalleryImage;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      role="group"
      aria-label={`Acciones de la foto «${image.title}»`}
      className="glass-dark scope-media absolute top-3 left-3 z-10 flex items-center gap-0.5 rounded-full p-1"
    >
      <button type="button" className={mediaButton} onClick={onEdit} aria-label={`Editar la foto «${image.title}»`}>
        <Pencil aria-hidden="true" className="size-4.5" />
      </button>
      <button
        type="button"
        className={`${mediaButton} hover:bg-[#B42318]/80`}
        onClick={onDelete}
        aria-label={`Eliminar la foto «${image.title}»`}
      >
        <Trash2 aria-hidden="true" className="size-4.5" />
      </button>
    </div>
  );
}

type UnitQuickActionsProps = {
  unit: Unit;
  isFirst: boolean;
  isLast: boolean;
  onEdit: () => void;
  onAddTopic: () => void;
  onTogglePublish: () => void;
  onMove: (delta: -1 | 1) => void;
  onDelete: () => void;
};

/** Editar y menú con el resto de las acciones de una unidad (modo edición). */
export function UnitQuickActions({
  unit,
  isFirst,
  isLast,
  onEdit,
  onAddTopic,
  onTogglePublish,
  onMove,
  onDelete,
}: UnitQuickActionsProps) {
  const name = `Unidad ${toRoman(unit.number)}`;
  return (
    <div className="flex shrink-0 items-center gap-1">
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="outline"
              size="icon-sm"
              onClick={onEdit}
              aria-label={`Editar la ${name}`}
              className="bg-raised"
            />
          }
        >
          <Pencil aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent>Editar unidad</TooltipContent>
      </Tooltip>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="outline" size="icon-sm" aria-label={`Más acciones de la ${name}`} className="bg-raised" />}
        >
          <Ellipsis aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuItem onClick={onEdit}>
            <Pencil aria-hidden="true" />
            Editar unidad
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onAddTopic}>
            <Plus aria-hidden="true" />
            Agregar tema
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onTogglePublish}>
            {unit.isPublished ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            {unit.isPublished ? "Ocultar a los estudiantes" : "Publicar"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => onMove(-1)} disabled={isFirst}>
            <ArrowUp aria-hidden="true" />
            Subir
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onMove(1)} disabled={isLast}>
            <ArrowDown aria-hidden="true" />
            Bajar
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={onDelete}>
            <Trash2 aria-hidden="true" />
            Eliminar unidad
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/** Editar y eliminar un tema (modo edición). */
export function TopicQuickActions({
  topic,
  label,
  onEdit,
  onDelete,
}: {
  topic: Topic;
  /** "3.2" */
  label: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    // En móvil los botones se apilan para dejarle más ancho al título.
    <div className="-my-1 flex shrink-0 flex-col items-center gap-0.5 sm:flex-row" data-topic-id={topic.id}>
      <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Editar el tema ${label}`} title="Editar tema">
        <Pencil aria-hidden="true" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onDelete}
        aria-label={`Eliminar el tema ${label}`}
        title="Eliminar tema"
        className="hover:bg-destructive/10 hover:text-destructive"
      >
        <Trash2 aria-hidden="true" />
      </Button>
    </div>
  );
}
