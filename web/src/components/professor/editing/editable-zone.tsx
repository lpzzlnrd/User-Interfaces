"use client";

import { Pencil } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type EditableZoneProps = {
  /** Texto de la pestaña ("Editar banner"). */
  label: string;
  editing: boolean;
  /** Su editor está abierto: contorno sólido. */
  selected?: boolean;
  /** Zonas oscuras (banner con foto, footer): contorno más claro. */
  tone?: "light" | "dark";
  onEdit: () => void;
  className?: string;
  children: ReactNode;
};

/**
 * Envuelve una zona de la página. En modo edición muestra un contorno
 * punteado al pasar el mouse o con el foco y una pestaña "Editar …" que
 * acompaña el desplazamiento (en pantallas táctiles queda siempre visible).
 */
export function EditableZone({
  label,
  editing,
  selected = false,
  tone = "light",
  onEdit,
  className,
  children,
}: EditableZoneProps) {
  return (
    <div
      className={cn("edit-zone relative isolate", className)}
      data-editing={editing || undefined}
      data-selected={(editing && selected) || undefined}
      data-tone={tone}
    >
      {editing ? (
        <div className="edit-zone-rail wrap">
          <button
            type="button"
            className="edit-zone-tab"
            onClick={onEdit}
            aria-haspopup="dialog"
            aria-expanded={selected}
          >
            <Pencil aria-hidden="true" className="size-4" />
            {label}
          </button>
        </div>
      ) : null}
      {children}
    </div>
  );
}
