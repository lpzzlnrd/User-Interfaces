"use client";

import { ImageUp, X } from "lucide-react";
import { useState, type Ref } from "react";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/font-file";
import { IMAGE_ACCEPT } from "@/lib/image-file";
import { cn } from "@/lib/utils";

type ImageDropzoneProps = {
  id: string;
  inputRef?: Ref<HTMLInputElement>;
  file: File | null;
  /** Miniatura local del archivo elegido. */
  previewUrl?: string | null;
  invalid?: boolean;
  disabled?: boolean;
  describedBy?: string;
  /** Texto principal cuando no hay archivo ("Arrastra una foto aquí o elígela"). */
  prompt?: string;
  onSelect: (file: File) => void;
  onClear: () => void;
};

/**
 * Zona para arrastrar y soltar que sigue siendo un `input type="file"` real
 * (transparente, cubre toda la zona): recibe clics, teclado y archivos soltados.
 */
export function ImageDropzone({
  id,
  inputRef,
  file,
  previewUrl,
  invalid,
  disabled,
  describedBy,
  prompt = "Arrastra una foto aquí o",
  onSelect,
  onClear,
}: ImageDropzoneProps) {
  const [dragging, setDragging] = useState(false);

  return (
    <div
      onDragEnter={() => setDragging(true)}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={() => setDragging(false)}
      className={cn(
        "relative mt-1 flex min-h-24 items-center gap-3 rounded-xl border-2 border-dashed px-3 py-3 transition-colors",
        "has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring",
        file ? "border-[#9CA3AF] bg-white" : "border-[#C4C9D2] bg-[#F9FAFB]",
        !disabled && "hover:border-[#6B7280] hover:bg-white",
        dragging && "border-[#2563EB] bg-[#EFF6FF]",
        invalid && "border-destructive bg-[#FEF2F2] hover:border-destructive",
        disabled && "opacity-60",
      )}
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={IMAGE_ACCEPT}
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
      {previewUrl && !invalid ? (
        // eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:)
        <img
          src={previewUrl}
          alt=""
          className="h-16 w-24 shrink-0 rounded-lg object-cover ring-1 ring-black/10"
        />
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            "grid size-12 shrink-0 place-items-center rounded-xl bg-white text-[#4B5563] ring-1 ring-black/10",
            invalid && "text-destructive",
          )}
        >
          <ImageUp className="size-5" />
        </span>
      )}
      <div aria-hidden="true" className="pointer-events-none min-w-0 flex-1 leading-snug">
        {dragging ? (
          <p className="font-semibold text-[#1D4ED8]">Suelta la imagen para cargarla</p>
        ) : file ? (
          <>
            <p className="truncate font-semibold">{file.name}</p>
            <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">
              {formatBytes(file.size)} · <span className="underline underline-offset-2">Cambiar imagen</span>
            </p>
          </>
        ) : (
          <>
            <p className="font-semibold">
              {prompt} <span className="text-[#1D4ED8] underline underline-offset-2">elígela</span>
            </p>
            <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">JPG, PNG o WebP · hasta 8 MB</p>
          </>
        )}
      </div>
      {file && !disabled ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onClear}
          aria-label={`Quitar la imagen ${file.name}`}
          className="relative z-20 shrink-0"
        >
          <X aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  );
}
