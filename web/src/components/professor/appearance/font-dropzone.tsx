"use client";

import { FileType2, Upload, X } from "lucide-react";
import { useState, type Ref } from "react";
import { Button } from "@/components/ui/button";
import type { FontFormat } from "@/lib/api/types";
import { FONT_ACCEPT, FORMAT_LABEL, formatBytes } from "@/lib/font-file";
import { cn } from "@/lib/utils";

type FontDropzoneProps = {
  id: string;
  inputRef: Ref<HTMLInputElement>;
  file: File | null;
  /** Formato detectado por la firma del archivo, si es válido. */
  format: FontFormat | null;
  invalid: boolean;
  disabled?: boolean;
  describedBy?: string;
  onSelect: (file: File) => void;
  onClear: () => void;
};

/**
 * Zona para arrastrar y soltar que sigue siendo un `input type="file"` real:
 * el input cubre toda la zona (transparente), así recibe clics, teclado y
 * archivos soltados sin código extra.
 */
export function FontDropzone({
  id,
  inputRef,
  file,
  format,
  invalid,
  disabled,
  describedBy,
  onSelect,
  onClear,
}: FontDropzoneProps) {
  const [dragging, setDragging] = useState(false);

  return (
    <div
      onDragEnter={() => setDragging(true)}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={() => setDragging(false)}
      className={cn(
        "relative flex min-h-24 items-center gap-3 rounded-xl border-2 border-dashed px-3.5 py-3 transition-colors",
        "has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring",
        file ? "border-[#9CA3AF] bg-white" : "border-[#C4C9D2] bg-[#F9FAFB]",
        !disabled && "hover:border-[#6B7280] hover:bg-white",
        dragging && "border-primary bg-[#F4F6EC]",
        invalid && "border-destructive bg-[#FEF2F2] hover:border-destructive",
        disabled && "opacity-60",
      )}
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={FONT_ACCEPT}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(event) => {
          const selected = event.target.files?.[0];
          // Si se cancela el selector se conserva el archivo anterior.
          if (selected) onSelect(selected);
        }}
        className="absolute inset-0 z-10 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
      />
      <span
        aria-hidden="true"
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-xl",
          file && !invalid ? "bg-[#ECEFE3] text-primary" : "bg-white text-[#4B5563] ring-1 ring-black/10",
          invalid && "bg-white text-destructive",
        )}
      >
        {file ? <FileType2 className="size-5" /> : <Upload className="size-5" />}
      </span>
      <div aria-hidden="true" className="pointer-events-none min-w-0 flex-1 leading-snug">
        {dragging ? (
          <p className="font-semibold text-primary">Suelta el archivo para cargarlo</p>
        ) : file ? (
          <>
            <p className="truncate font-semibold">{file.name}</p>
            <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">
              {format ? `${FORMAT_LABEL[format]} · ` : ""}
              {formatBytes(file.size)} · <span className="underline underline-offset-2">Cambiar archivo</span>
            </p>
          </>
        ) : (
          <>
            <p className="font-semibold">
              Arrastra el archivo aquí o <span className="text-primary underline underline-offset-2">elígelo</span>
            </p>
            <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">TTF, OTF, WOFF o WOFF2 · hasta 5 MB</p>
          </>
        )}
      </div>
      {file && !disabled ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onClear}
          aria-label={`Quitar el archivo ${file.name}`}
          className="relative z-20 shrink-0"
        >
          <X aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  );
}
