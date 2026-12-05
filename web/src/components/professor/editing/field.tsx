"use client";

import type { ReactNode, Ref } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type FieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  help?: ReactNode;
  /** Límite de caracteres: se muestra un contador al acercarse. */
  max?: number;
  optional?: boolean;
  multiline?: boolean;
  rows?: number;
  type?: "text" | "email";
  placeholder?: string;
  autoComplete?: string;
  inputRef?: Ref<HTMLInputElement & HTMLTextAreaElement>;
  className?: string;
  inputClassName?: string;
};

const textareaClass =
  "block w-full min-w-0 resize-y rounded-lg border border-input bg-raised px-3.5 py-2.5 text-base leading-relaxed text-foreground shadow-xs transition-colors outline-none placeholder:text-muted-foreground/80 hover:border-[color-mix(in_oklab,var(--theme-input),var(--theme-text)_25%)] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20";

/** Campo con etiqueta, ayuda, error en línea y contador de caracteres. */
export function Field({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  help,
  max,
  optional,
  multiline,
  rows = 3,
  type = "text",
  placeholder,
  autoComplete = "off",
  inputRef,
  className,
  inputClassName,
}: FieldProps) {
  const length = value.trim().length;
  const showCount = max !== undefined && (multiline || length >= max * 0.8);
  const over = max !== undefined && length > max;
  const describedBy = [error || help ? `${id}-help` : null, showCount ? `${id}-count` : null]
    .filter(Boolean)
    .join(" ");

  const shared = {
    id,
    value,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
    onBlur,
    placeholder,
    autoComplete,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy || undefined,
    "aria-required": optional ? undefined : true,
  };

  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="block text-sm font-semibold">
          {label}
          {optional ? <span className="ml-1.5 font-normal text-muted-foreground">(opcional)</span> : null}
        </label>
        {showCount ? (
          <span
            id={`${id}-count`}
            className={cn("text-xs tabular-nums", over ? "font-semibold text-destructive" : "text-muted-foreground")}
          >
            <span className="sr-only">Caracteres usados: </span>
            {length}/{max}
          </span>
        ) : null}
      </div>
      {multiline ? (
        <textarea ref={inputRef} rows={rows} className={cn("mt-1", textareaClass, inputClassName)} {...shared} />
      ) : (
        <Input ref={inputRef} type={type} className={cn("mt-1", inputClassName)} {...shared} />
      )}
      {error || help ? (
        <p
          id={`${id}-help`}
          className={
            error
              ? "mt-1 text-sm leading-snug font-medium text-destructive"
              : "mt-1 text-xs leading-snug text-muted-foreground"
          }
        >
          {error ?? help}
        </p>
      ) : null}
    </div>
  );
}
