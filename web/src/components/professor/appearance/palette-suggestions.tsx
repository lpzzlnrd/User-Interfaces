"use client";

import { Check, Sparkles, X } from "lucide-react";
import { useMemo, type Ref } from "react";
import { Button } from "@/components/ui/button";
import { PRESET_SUGGESTIONS, generateHarmonies, sameColors, type SuggestedPalette } from "@/lib/palettes";
import { COLOR_ROLES, type ColorRole, type ThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { COLOR_ROLE_INFO, roleLabel } from "./color-roles";
import { PalettePreview } from "./palette-preview";

type PaletteSuggestionsProps = {
  seed: { color: string; role: ColorRole };
  draft: ThemeColors;
  onApply: (palette: SuggestedPalette) => void;
  onClose: () => void;
  headingRef?: Ref<HTMLHeadingElement>;
};

/** Menú de paletas sugeridas: armonías del color elegido y paletas listas. */
export function PaletteSuggestions({ seed, draft, onApply, onClose, headingRef }: PaletteSuggestionsProps) {
  const generated = useMemo(() => generateHarmonies(seed.color, seed.role), [seed.color, seed.role]);

  return (
    <section
      aria-labelledby="paletas-sugeridas"
      className="animate-in rounded-2xl border bg-raised p-3.5 shadow-sm duration-300 fade-in-0 slide-in-from-top-2 sm:p-4"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#FEF3C7] text-[#92400E]"
        >
          <Sparkles className="size-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3
            id="paletas-sugeridas"
            ref={headingRef}
            tabIndex={-1}
            className="scroll-mt-4 text-base font-semibold outline-none"
          >
            Paletas sugeridas
          </h3>
          <p className="mt-0.5 text-[0.8125rem] leading-snug text-muted-foreground">
            Combinan con el {roleLabel(seed.role)}{" "}
            <span className="inline-flex items-center gap-1 align-middle font-mono text-foreground">
              <span
                aria-hidden="true"
                className="inline-block size-3 rounded-[3px] ring-1 ring-black/15"
                style={{ backgroundColor: seed.color }}
              />
              {seed.color}
            </span>
            . Haz clic en una para probarla en el sitio.
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          aria-label="Ocultar las paletas sugeridas"
          className="-mt-1 -mr-1"
        >
          <X aria-hidden="true" />
        </Button>
      </div>

      <PaletteGroup
        title="A partir de tu color"
        palettes={generated}
        draft={draft}
        onApply={onApply}
      />
      <PaletteGroup title="Paletas listas" palettes={PRESET_SUGGESTIONS} draft={draft} onApply={onApply} />
    </section>
  );
}

function PaletteGroup({
  title,
  palettes,
  draft,
  onApply,
}: {
  title: string;
  palettes: SuggestedPalette[];
  draft: ThemeColors;
  onApply: (palette: SuggestedPalette) => void;
}) {
  return (
    <div className="mt-4">
      <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</h4>
      <ul className="mt-2 grid grid-cols-2 gap-2.5 @md/panel:grid-cols-4">
        {palettes.map((palette) => (
          <li key={palette.id}>
            <PaletteCard palette={palette} applied={sameColors(palette.colors, draft)} onApply={onApply} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function PaletteCard({
  palette,
  applied,
  onApply,
}: {
  palette: SuggestedPalette;
  applied: boolean;
  onApply: (palette: SuggestedPalette) => void;
}) {
  const colorsText = COLOR_ROLES.map(
    (role) => `${COLOR_ROLE_INFO[role].label} ${palette.colors[role]}`,
  ).join(", ");

  return (
    <button
      type="button"
      onClick={() => onApply(palette)}
      title={`${palette.description}\n${colorsText}`}
      className={cn(
        "group/card flex w-full cursor-pointer flex-col gap-1.5 rounded-xl border bg-raised p-1.5 text-left transition-[border-color,box-shadow,translate] duration-150 hover:-translate-y-0.5 hover:border-[#9CA3AF] hover:shadow-md",
        applied && "border-primary ring-2 ring-primary/25 hover:border-primary",
      )}
    >
      <PalettePreview colors={palette.colors} />
      <span className="flex min-w-0 items-center justify-between gap-1 px-0.5">
        <span className="truncate text-[0.8125rem] font-semibold">{palette.name}</span>
        {applied ? (
          <Check aria-hidden="true" className="size-4 shrink-0 text-primary-text" strokeWidth={2.75} />
        ) : null}
      </span>
      <span aria-hidden="true" className="flex gap-1 px-0.5 pb-0.5">
        {COLOR_ROLES.map((role) => (
          <span
            key={role}
            className="h-3.5 flex-1 rounded-[4px] ring-1 ring-black/10"
            style={{ backgroundColor: palette.colors[role] }}
          />
        ))}
      </span>
      <span className="sr-only">
        {applied ? "Aplicada. " : "Aplicar. "}
        {palette.description} Colores: {colorsText}.
      </span>
    </button>
  );
}
