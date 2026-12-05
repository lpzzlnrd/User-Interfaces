"use client";

import { CircleCheck, Eye, TriangleAlert, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MIN_TEXT_CONTRAST, adjustForContrast, adjustForOnColor } from "@/lib/palettes";
import {
  contrastLevel,
  contrastRatio,
  onColor,
  relativeLuminance,
  type ContrastLevel,
  type ThemeColors,
} from "@/lib/theme";
import { cn } from "@/lib/utils";

export type ContrastFix = {
  colors: Partial<ThemeColors>;
  /** Descripción del ajuste para el aviso de confirmación. */
  summary: string;
};

type ContrastPair = {
  id: string;
  label: string;
  usage: string;
  foreground: string;
  background: string;
  advice: string;
  fix: () => ContrastFix;
};

const LEVEL_UI: Record<ContrastLevel, { badge: string; verdict: string; className: string }> = {
  AAA: { badge: "AAA", verdict: "Se lee muy bien", className: "bg-[#DCFCE7] text-[#14532D]" },
  AA: { badge: "AA", verdict: "Se lee bien", className: "bg-[#DCFCE7] text-[#14532D]" },
  "AA-large": {
    badge: "Bajo",
    verdict: "Cuesta leerlo; solo sirve en textos grandes",
    className: "bg-[#FEF3C7] text-[#78350F]",
  },
  fail: { badge: "Bajo", verdict: "No se lee bien", className: "bg-[#FEE2E2] text-[#7F1D1D]" },
};

/** Ratio con un decimal, truncado para no mostrar "4.5" cuando en realidad es 4.47. */
export function formatRatio(ratio: number): string {
  return `${(Math.floor(ratio * 10) / 10).toFixed(1)}:1`;
}

function fillPair(
  id: string,
  label: string,
  usage: string,
  color: string,
  key: "primary" | "secondary" | "accent",
  noun: string,
): ContrastPair {
  return {
    id,
    label,
    usage,
    foreground: onColor(color),
    background: color,
    advice: `El texto ${onColor(color) === "#FFFFFF" ? "blanco" : "oscuro"} no resalta sobre el ${noun}. Usa un tono un poco más ${onColor(color) === "#FFFFFF" ? "oscuro" : "claro"}.`,
    fix: () => {
      const fixed = adjustForOnColor(color);
      return {
        colors: { [key]: fixed },
        summary: `El ${noun} pasó a ${fixed}: su texto ahora tiene ${formatRatio(contrastRatio(fixed, onColor(fixed)))}.`,
      };
    },
  };
}

export function contrastPairs(colors: ThemeColors): ContrastPair[] {
  const lightBackground = relativeLuminance(colors.background) > 0.18;
  return [
    {
      id: "texto",
      label: "Texto sobre el fondo",
      usage: "Párrafos y títulos",
      foreground: colors.text,
      background: colors.background,
      advice: lightBackground
        ? "Oscurece el texto o aclara el fondo para que se distingan mejor."
        : "Aclara el texto u oscurece el fondo para que se distingan mejor.",
      fix: () => {
        const fixed = adjustForContrast(colors.text, colors.background);
        return {
          colors: { text: fixed },
          summary: `El texto pasó a ${fixed} y ahora tiene ${formatRatio(contrastRatio(fixed, colors.background))} sobre el fondo.`,
        };
      },
    },
    fillPair("primario", "Texto sobre el primario", "Botones y menú activo", colors.primary, "primary", "primario"),
    fillPair("secundario", "Texto sobre el secundario", "Números de unidad", colors.secondary, "secondary", "secundario"),
    fillPair("acento", "Texto sobre el acento", "Logo y botón «Ver contenido»", colors.accent, "accent", "acento"),
  ];
}

type ContrastCheckProps = {
  colors: ThemeColors;
  onFix: (fix: ContrastFix) => void;
};

/** "¿Se lee bien?": contraste WCAG de cada combinación de texto y fondo del sitio. */
export function ContrastCheck({ colors, onFix }: ContrastCheckProps) {
  const pairs = contrastPairs(colors);
  const lowCount = pairs.filter((pair) => contrastRatio(pair.foreground, pair.background) < MIN_TEXT_CONTRAST).length;

  return (
    <section aria-labelledby="contraste-titulo" className="rounded-2xl border bg-raised shadow-sm">
      <div className="flex items-start gap-3 border-b px-3.5 py-3 sm:px-4">
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#E0E7FF] text-[#3730A3]">
          <Eye className="size-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id="contraste-titulo" className="text-base font-semibold">
            ¿Se lee bien?
          </h3>
          <p className="mt-0.5 text-[0.8125rem] leading-snug text-muted-foreground">
            Revisamos el contraste con la norma WCAG: se necesita al menos 4.5:1 para leer sin esfuerzo.
          </p>
        </div>
      </div>

      <p
        role="status"
        className={cn(
          "flex items-center gap-2 border-b px-3.5 py-2 text-sm font-medium sm:px-4",
          lowCount === 0 ? "bg-[#F0FDF4] text-[#14532D]" : "bg-[#FFFBEB] text-[#713F12]",
        )}
      >
        {lowCount === 0 ? (
          <>
            <CircleCheck aria-hidden="true" className="size-4 text-[#15803D]" />
            Todo se lee bien con estos colores.
          </>
        ) : (
          <>
            <TriangleAlert aria-hidden="true" className="size-4 text-[#B45309]" />
            {lowCount === 1
              ? "Hay 1 combinación difícil de leer."
              : `Hay ${lowCount} combinaciones difíciles de leer.`}
          </>
        )}
      </p>

      <ul className="divide-y">
        {pairs.map((pair) => (
          <ContrastRow key={pair.id} pair={pair} onFix={onFix} />
        ))}
      </ul>
    </section>
  );
}

function ContrastRow({ pair, onFix }: { pair: ContrastPair; onFix: (fix: ContrastFix) => void }) {
  const ratio = contrastRatio(pair.foreground, pair.background);
  const level = contrastLevel(ratio);
  const ui = LEVEL_UI[level];
  const low = ratio < MIN_TEXT_CONTRAST;

  return (
    <li className="px-3.5 py-3 sm:px-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-xl text-lg font-bold ring-1 ring-black/10"
          style={{ backgroundColor: pair.background, color: pair.foreground, fontFamily: "var(--font-site)" }}
        >
          Aa
        </span>
        <div className="min-w-0 flex-1">
          <p className="leading-tight font-semibold">{pair.label}</p>
          <p className="mt-0.5 text-[0.8125rem] leading-snug text-muted-foreground">
            {pair.usage} · {ui.verdict}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="font-mono text-sm font-semibold tabular-nums">
            <span className="sr-only">Contraste </span>
            {formatRatio(ratio)}
          </span>
          <span className={cn("rounded-full px-2 py-px text-xs font-bold", ui.className)}>{ui.badge}</span>
        </div>
      </div>
      {low ? (
        <div
          className={cn(
            "mt-2.5 flex flex-col gap-2 rounded-xl border px-3 py-2.5 text-sm sm:flex-row sm:items-center",
            level === "fail"
              ? "border-[#FECACA] bg-[#FEF2F2] text-[#7F1D1D]"
              : "border-[#FDE68A] bg-[#FFFBEB] text-[#713F12]",
          )}
        >
          <p className="min-w-0 flex-1 leading-snug">{pair.advice}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onFix(pair.fix())}
            className="self-start bg-raised sm:self-center"
          >
            <WandSparkles aria-hidden="true" />
            Corregir
            <span className="sr-only"> {pair.label.toLowerCase()} hasta 4.5:1</span>
          </Button>
        </div>
      ) : null}
    </li>
  );
}
