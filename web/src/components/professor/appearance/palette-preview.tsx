import { deriveColors, type ThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

/**
 * Miniatura del sitio con una paleta: barra superior, título, botón, tarjeta
 * y pie oscuro. Es decorativa; los colores se describen en el texto de la tarjeta.
 */
export function PalettePreview({ colors, className }: { colors: ThemeColors; className?: string }) {
  const d = deriveColors(colors);
  const line = { backgroundColor: d.muted, opacity: 0.45 };

  return (
    <div
      aria-hidden="true"
      className={cn("flex aspect-[16/10] w-full flex-col overflow-hidden rounded-lg ring-1 ring-black/10", className)}
      style={{ backgroundColor: colors.background, color: colors.text, fontFamily: "var(--font-site)" }}
    >
      {/* Barra */}
      <div
        className="flex h-[16%] shrink-0 items-center gap-[4%] border-b px-[5%]"
        style={{ backgroundColor: d.raised, borderColor: d.border }}
      >
        <span className="aspect-square h-[55%] rounded-[3px]" style={{ backgroundColor: colors.accent }} />
        <span className="h-[18%] w-[22%] rounded-full" style={{ backgroundColor: colors.text, opacity: 0.75 }} />
        <span
          className="ml-auto h-[52%] w-[16%] rounded-full"
          style={{ backgroundColor: colors.primary }}
        />
        <span className="h-[18%] w-[10%] rounded-full" style={line} />
      </div>

      {/* Contenido */}
      <div className="flex min-h-0 flex-1 gap-[5%] px-[6%] py-[5%]">
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-[7%]">
          <span className="truncate text-[11px] leading-none font-bold">Título</span>
          <span className="h-[7%] w-full rounded-full" style={line} />
          <span className="h-[7%] w-3/4 rounded-full" style={line} />
          <span
            className="mt-[3%] inline-flex h-[24%] w-fit items-center rounded-[4px] px-[9%] text-[8px] leading-none font-bold"
            style={{ backgroundColor: colors.primary, color: d.onPrimary }}
          >
            Botón
          </span>
        </div>
        <div
          className="flex w-[40%] flex-col gap-[9%] rounded-md border p-[5%]"
          style={{ backgroundColor: d.raised, borderColor: d.border }}
        >
          <span className="h-[12%] w-[55%] rounded-full" style={{ backgroundColor: colors.secondary }} />
          <span className="h-[8%] w-full rounded-full" style={line} />
          <span className="h-[8%] w-4/5 rounded-full" style={line} />
          <span className="mt-auto aspect-square h-[18%] rounded-full" style={{ backgroundColor: colors.accent }} />
        </div>
      </div>

      {/* Pie */}
      <div className="h-[9%] shrink-0" style={{ backgroundColor: d.dark }} />
    </div>
  );
}
