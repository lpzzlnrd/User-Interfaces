"use client";

import { Loader2, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Font } from "@/lib/api/types";
import { FORMAT_LABEL, MAX_FONTS } from "@/lib/font-file";
import { fontStack } from "@/lib/theme";
import { cn } from "@/lib/utils";

type FontsTableProps = {
  fonts: Font[];
  activeId: number | null;
  /** Fuente que se está activando (deshabilita la selección mientras tanto). */
  activatingId: number | null;
  highlightId: number | null;
  onActivate: (font: Font) => void;
  onEdit: (font: Font) => void;
  onDelete: (font: Font) => void;
};

export const radioId = (font: Pick<Font, "id">) => `fuente-activa-${font.id}`;

const sizesText = (font: Font) => `${font.sizeTitle} / ${font.sizeSubtitle} / ${font.sizeParagraph}`;
const sizesLabel = (font: Font) =>
  `Título ${font.sizeTitle} px, subtítulo ${font.sizeSubtitle} px, párrafo ${font.sizeParagraph} px`;
const authorText = (font: Font) => font.createdByName ?? "Cuenta eliminada";

// Columnas que se esconden según el ancho disponible; sus datos pasan bajo el nombre.
const WIDE = "hidden @[31rem]/fonts:table-cell";
const MEDIUM = "hidden @[22rem]/fonts:table-cell";

/**
 * Tabla de tipografías registradas. El radio "Activa" es de selección única
 * (mismo `name`); cada nombre se escribe con su propia fuente.
 */
export function FontsTable({
  fonts,
  activeId,
  activatingId,
  highlightId,
  onActivate,
  onEdit,
  onDelete,
}: FontsTableProps) {
  return (
    <div className="@container/fonts">
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">
          Tipografías registradas, {fonts.length} de {MAX_FONTS}. La marcada como activa se usa en todo el sitio.
        </caption>
        <thead>
          <tr className="border-b bg-[#F9FAFB] text-xs font-semibold tracking-wide text-[#4B5563] uppercase">
            <th scope="col" className="w-14 py-2.5 pr-1 pl-3 font-semibold sm:pl-4">
              Activa
            </th>
            <th scope="col" className="px-2 py-2.5 font-semibold">
              Nombre
            </th>
            <th scope="col" className={cn(MEDIUM, "px-2 py-2.5 text-center font-semibold")}>
              Muestra
            </th>
            <th scope="col" className={cn(MEDIUM, "px-2 py-2.5 font-semibold")}>
              Tamaños <span className="whitespace-nowrap normal-case">(px)</span>
            </th>
            <th scope="col" className={cn(WIDE, "px-2 py-2.5 font-semibold")}>
              Registrada por
            </th>
            <th scope="col" className="py-2.5 pr-3 pl-1 text-right font-semibold sm:pr-4">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {fonts.map((font) => {
            const active = font.id === activeId;
            const family = fontStack(font.family);
            return (
              <tr
                key={font.id}
                className={cn(
                  "border-b align-middle transition-colors last:border-b-0",
                  active ? "bg-[#F5F7EE]" : "hover:bg-[#FAFAFA]",
                  font.id === highlightId && "row-highlight",
                )}
              >
                <td className="py-3 pr-1 pl-3 sm:pl-4">
                  <span className="relative grid size-8 place-items-center">
                    <input
                      id={radioId(font)}
                      type="radio"
                      name="tipografia-activa"
                      value={font.id}
                      checked={active}
                      disabled={activatingId !== null}
                      onChange={() => onActivate(font)}
                      aria-label={`Usar ${font.name} en el sitio`}
                      className={cn(
                        "size-5 cursor-pointer accent-[#4D5B23] disabled:cursor-wait",
                        activatingId === font.id && "opacity-0",
                      )}
                    />
                    {activatingId === font.id ? (
                      <Loader2 aria-hidden="true" className="absolute size-5 animate-spin text-primary" />
                    ) : null}
                  </span>
                </td>
                <td className="min-w-0 px-2 py-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span
                      className="text-[1.125rem] leading-tight font-semibold break-words"
                      style={{ fontFamily: family }}
                    >
                      {font.name}
                    </span>
                    {active ? (
                      <span className="rounded-full bg-primary px-2 py-px text-[0.6875rem] font-bold text-primary-foreground">
                        En uso
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs leading-snug text-muted-foreground tabular-nums @[22rem]/fonts:hidden">
                    <span aria-hidden="true">{sizesText(font)} px</span>
                    <span className="sr-only">{sizesLabel(font)}</span>
                  </p>
                  <p className="mt-1 text-xs leading-snug text-muted-foreground">
                    <span className="sr-only">Formato </span>
                    <span className="rounded bg-[#F3F4F6] px-1 py-px font-mono text-[0.6875rem] font-semibold text-[#374151]">
                      {FORMAT_LABEL[font.format]}
                    </span>
                    <span className="@[31rem]/fonts:hidden"> · Registrada por {authorText(font)}</span>
                  </p>
                </td>
                <td className={cn(MEDIUM, "px-2 py-3 text-center")}>
                  <span aria-hidden="true" className="text-2xl leading-none" style={{ fontFamily: family }}>
                    Aa
                  </span>
                  <span className="sr-only">Muestra de {font.name}</span>
                </td>
                <td className={cn(MEDIUM, "px-2 py-3 whitespace-nowrap tabular-nums")} title={sizesLabel(font)}>
                  <span aria-hidden="true">{sizesText(font)}</span>
                  <span className="sr-only">{sizesLabel(font)}</span>
                </td>
                <td className={cn(WIDE, "px-2 py-3 leading-snug")}>{authorText(font)}</td>
                <td className="py-3 pr-3 pl-1 sm:pr-4">
                  <div className="flex items-center justify-end gap-0.5">
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => onEdit(font)}
                            aria-label={`Editar ${font.name}`}
                          />
                        }
                      >
                        <Pencil aria-hidden="true" />
                      </TooltipTrigger>
                      <TooltipContent className="appearance-chrome">Editar nombre y tamaños</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            disabled={active}
                            focusableWhenDisabled
                            onClick={() => onDelete(font)}
                            aria-label={
                              active
                                ? `Eliminar ${font.name}. No disponible: activa otra tipografía antes de eliminar esta`
                                : `Eliminar ${font.name}`
                            }
                            className="text-destructive hover:bg-[#FEF2F2] aria-disabled:pointer-events-auto aria-disabled:cursor-not-allowed aria-disabled:text-[#9CA3AF] aria-disabled:hover:bg-transparent"
                          />
                        }
                      >
                        <Trash2 aria-hidden="true" />
                      </TooltipTrigger>
                      <TooltipContent className="appearance-chrome">
                        {active ? "Activa otra tipografía antes de eliminar esta" : "Eliminar"}
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
