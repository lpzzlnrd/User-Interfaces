import type { ReactNode } from "react";
import type { TypeScale } from "@/lib/theme";
import { cn } from "@/lib/utils";

type FontSampleProps = {
  /** Pila CSS de la fuente; null usa la tipografía actual del sitio. */
  fontFamily: string | null;
  scale: TypeScale;
  /** Texto pequeño sobre la muestra (estado de carga, origen de la fuente). */
  caption?: ReactNode;
  className?: string;
};

// Tamaño real, limitado al ancho de la tarjeta para que no se desborde en pantallas angostas.
const fit = (px: number, maxInline: number) => `min(${px}px, ${maxInline}cqi)`;

/** Vista previa de una tipografía con sus tres tamaños: título, subtítulo y párrafo. */
export function FontSample({ fontFamily, scale, caption, className }: FontSampleProps) {
  const family = fontFamily ?? "var(--font-site)";
  return (
    <figure
      className={cn(
        "@container shrink-0 overflow-hidden rounded-xl border bg-[#FFFDF9] text-[#1F2937] shadow-[inset_0_1px_0_rgb(255_255_255/0.8)]",
        className,
      )}
    >
      {caption ? (
        <figcaption className="flex items-center gap-2 border-b bg-white/70 px-3.5 py-2 text-xs font-medium text-muted-foreground">
          {caption}
        </figcaption>
      ) : null}
      <div className="flex flex-col gap-3 px-3.5 py-4 sm:px-4" style={{ fontFamily: family }}>
        <SampleLine label="Título" size={scale.title}>
          <span
            className="block leading-[1.08] font-bold tracking-[-0.015em] text-balance"
            style={{ fontSize: fit(scale.title, 19) }}
          >
            Unidad I
          </span>
        </SampleLine>
        <SampleLine label="Subtítulo" size={scale.subtitle}>
          <span className="block leading-snug font-semibold" style={{ fontSize: fit(scale.subtitle, 8) }}>
            Introducción a los métodos cuantitativos
          </span>
        </SampleLine>
        <SampleLine label="Párrafo" size={scale.paragraph}>
          <span className="block leading-relaxed" style={{ fontSize: fit(scale.paragraph, 6) }}>
            Los datos ayudan a tomar mejores decisiones. En esta unidad aprenderás a recolectarlos,
            ordenarlos e interpretarlos con calma.
          </span>
        </SampleLine>
      </div>
    </figure>
  );
}

function SampleLine({ label, size, children }: { label: string; size: number; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <span className="mb-0.5 block font-sans text-[0.6875rem] font-semibold tracking-wide text-[#6B7280] uppercase">
        {label} · {size} px
      </span>
      {children}
    </div>
  );
}
