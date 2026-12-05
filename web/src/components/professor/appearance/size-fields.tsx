"use client";

import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import {
  SIZE_FIELDS,
  SIZE_PRESETS,
  parseSizes,
  sizeError,
  toSizeDraft,
  type SizeDraft,
  type SizeKey,
} from "@/lib/font-file";
import { TYPE_SCALE_LIMITS } from "@/lib/theme";
import { cn } from "@/lib/utils";

type SizeFieldsProps = {
  value: SizeDraft;
  onChange: (next: SizeDraft) => void;
  disabled?: boolean;
  /** Muestra todos los errores (por ejemplo, después de intentar enviar). */
  showAllErrors?: boolean;
  /** Errores que devolvió la API, por campo. */
  serverErrors?: Partial<Record<SizeKey, string>>;
  className?: string;
};

/** Tres `input type="number"` (título, subtítulo y párrafo) con rango, unidad y tamaños rápidos. */
export function SizeFields({ value, onChange, disabled, showAllErrors, serverErrors, className }: SizeFieldsProps) {
  const id = useId();
  const [touched, setTouched] = useState<Partial<Record<SizeKey, boolean>>>({});
  const current = parseSizes(value);

  return (
    <fieldset disabled={disabled} className={cn("min-w-0", className)}>
      <legend className="font-semibold">Tamaños de letra</legend>
      <p className="text-[0.8125rem] leading-snug text-muted-foreground">
        En pixeles. En celulares el título y el subtítulo se achican solos para que quepan.
      </p>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <span id={`${id}-presets`} className="text-[0.8125rem] font-medium text-muted-foreground">
          Tamaños rápidos
        </span>
        <div role="group" aria-labelledby={`${id}-presets`} className="flex rounded-lg bg-[#F3F4F6] p-0.5">
          {SIZE_PRESETS.map((preset) => {
            const pressed =
              current !== null &&
              current.title === preset.scale.title &&
              current.subtitle === preset.scale.subtitle &&
              current.paragraph === preset.scale.paragraph;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={pressed}
                onClick={() => {
                  onChange(toSizeDraft(preset.scale));
                  setTouched({});
                }}
                className={cn(
                  "h-8 cursor-pointer rounded-md px-2.5 text-[0.8125rem] font-medium text-[#374151] transition-colors hover:text-[#111827] disabled:cursor-not-allowed disabled:opacity-50",
                  pressed && "bg-white font-semibold text-[#111827] shadow-sm ring-1 ring-black/5",
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 grid gap-3 @sm/panel:grid-cols-3">
        {SIZE_FIELDS.map(({ key, label, example }) => {
          const { min, max } = TYPE_SCALE_LIMITS[key];
          const inputId = `${id}-${key}`;
          const localError = touched[key] || showAllErrors ? sizeError(key, value[key]) : undefined;
          const error = localError ?? serverErrors?.[key];
          return (
            <div key={key} className="min-w-0">
              <label htmlFor={inputId} className="block text-sm font-semibold">
                {label}
              </label>
              <div className="relative mt-1">
                <Input
                  id={inputId}
                  type="number"
                  inputMode="numeric"
                  min={min}
                  max={max}
                  step={1}
                  required
                  value={value[key]}
                  onChange={(event) => onChange({ ...value, [key]: event.target.value })}
                  onBlur={() => setTouched((state) => ({ ...state, [key]: true }))}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={`${inputId}-help`}
                  className="h-11 pr-10 tabular-nums"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground"
                >
                  px
                </span>
              </div>
              <p
                id={`${inputId}-help`}
                className={cn(
                  "mt-1 text-xs leading-snug",
                  error ? "font-medium text-destructive" : "text-muted-foreground",
                )}
              >
                {error ?? `${example}. De ${min} a ${max} px.`}
              </p>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
