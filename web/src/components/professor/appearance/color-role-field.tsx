"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { ColorRole } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { COLOR_ROLE_INFO, roleLabel } from "./color-roles";

/** Texto del campo hexadecimal mientras se edita (puede ser inválido). */
export type HexEdit = { text: string; showError: boolean };

type ColorRoleFieldProps = {
  role: ColorRole;
  value: string;
  savedValue: string;
  defaultValue: string;
  edit?: HexEdit;
  /** Color nuevo desde el selector nativo (continuo) o desde el campo hexadecimal. */
  onPick: (role: ColorRole, value: string) => void;
  onHexEdit: (role: ColorRole, text: string, showError?: boolean) => void;
  onHexCommit: (role: ColorRole) => void;
  onHexCancel: (role: ColorRole) => void;
  /** El selector nativo se cerró (evento change): buen momento para mostrar sugerencias. */
  onPickEnd: (role: ColorRole) => void;
  onReset: (role: ColorRole) => void;
};

const HEX_CHARS = /^#?[0-9a-f]*$/i;

export function hexEditError(edit: HexEdit | undefined): string | undefined {
  if (!edit) return undefined;
  if (!HEX_CHARS.test(edit.text)) return "Usa solo números del 0 al 9 y letras de la A a la F.";
  if (edit.showError) return "Escribe 6 caracteres después de #, por ejemplo #4D5B23.";
  return undefined;
}

export function ColorRoleField({
  role,
  value,
  savedValue,
  defaultValue,
  edit,
  onPick,
  onHexEdit,
  onHexCommit,
  onHexCancel,
  onPickEnd,
  onReset,
}: ColorRoleFieldProps) {
  const id = useId();
  const pickerRef = useRef<HTMLInputElement>(null);
  const hexRef = useRef<HTMLInputElement>(null);
  const { label, description } = COLOR_ROLE_INFO[role];
  const error = hexEditError(edit);
  const unsaved = value !== savedValue;
  const changedFromDefault = value !== defaultValue;

  // React reporta cada movimiento del selector; el evento nativo "change" llega al cerrarlo.
  useEffect(() => {
    const picker = pickerRef.current;
    if (!picker) return;
    const handleChange = () => onPickEnd(role);
    picker.addEventListener("change", handleChange);
    return () => picker.removeEventListener("change", handleChange);
  }, [onPickEnd, role]);

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-3 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:px-4">
      <input
        ref={pickerRef}
        type="color"
        value={value.toLowerCase()}
        onChange={(event) => onPick(role, event.target.value)}
        aria-label={`Elegir el color ${roleLabel(role)} en la paleta`}
        aria-describedby={`${id}-desc`}
        className="color-swatch row-span-2 size-12 rounded-xl shadow-sm ring-1 ring-black/15 transition-transform hover:scale-105 sm:row-span-1"
      />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <label htmlFor={`${id}-hex`} className="font-semibold">
            {label}
          </label>
          {unsaved ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2 py-px text-xs font-medium text-[#78350F]">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-[#D97706]" />
              Sin guardar
            </span>
          ) : null}
        </div>
        <p id={`${id}-desc`} className="text-[0.8125rem] leading-snug text-muted-foreground">
          {description}
        </p>
      </div>
      <div className="col-start-2 flex items-center gap-1 sm:col-start-3 sm:row-start-1">
        <Input
          ref={hexRef}
          id={`${id}-hex`}
          value={edit?.text ?? value}
          onChange={(event) => onHexEdit(role, event.target.value)}
          onBlur={() => onHexCommit(role)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onHexCommit(role);
            } else if (event.key === "Escape" && edit) {
              // Escape revierte el campo; el panel ignora un Escape ya atendido (defaultPrevented).
              event.preventDefault();
              onHexCancel(role);
            }
          }}
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="characters"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-desc ${id}-error` : `${id}-desc`}
          className="h-10 w-[7.25rem] font-mono text-[0.95rem] tracking-wide uppercase"
        />
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => {
                  onReset(role);
                  // El botón se oculta al volver al original: el foco pasa al campo del código.
                  hexRef.current?.focus();
                }}
                aria-label={`Restablecer el ${roleLabel(role)} a su color original, ${defaultValue}`}
                className={cn(!changedFromDefault && "invisible")}
              />
            }
          >
            <RotateCcw aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent className="appearance-chrome">Volver al original ({defaultValue})</TooltipContent>
        </Tooltip>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="col-span-full text-sm font-medium text-destructive sm:col-start-2">
          {error}
        </p>
      ) : null}
    </div>
  );
}
