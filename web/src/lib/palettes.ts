// Paletas sugeridas y ajustes de contraste para el módulo de apariencia.
// Funciones puras: no tocan el DOM.
import {
  COLOR_ROLES,
  PRESET_PALETTES,
  contrastRatio,
  hexToHsl,
  hslToHex,
  normalizeHex,
  onColor,
  relativeLuminance,
  type ColorRole,
  type Hsl,
  type ThemeColors,
} from "./theme";

export type SuggestedPalette = {
  id: string;
  name: string;
  description: string;
  colors: ThemeColors;
};

/** Mínimo de contraste para texto normal (WCAG AA). */
export const MIN_TEXT_CONTRAST = 4.5;

export function sameColors(a: ThemeColors, b: ThemeColors): boolean {
  return COLOR_ROLES.every((role) => normalizeHex(a[role]) === normalizeHex(b[role]));
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/* Ajustes de contraste */

/**
 * Cambia solo la luminosidad de `color` (conserva tono y saturación) hasta
 * lograr `target` contra `against`. Primero prueba la dirección natural:
 * oscurecer sobre fondos claros y aclarar sobre fondos oscuros.
 */
export function adjustForContrast(color: string, against: string, target = MIN_TEXT_CONTRAST): string {
  if (contrastRatio(color, against) >= target) return color;
  const hsl = hexToHsl(color);
  const darkenFirst = relativeLuminance(against) > 0.18;
  for (const direction of darkenFirst ? [-1, 1] : [1, -1]) {
    for (let step = 1; step <= 100; step++) {
      const l = hsl.l + direction * step;
      if (l < 0 || l > 100) break;
      const candidate = hslToHex({ ...hsl, l });
      if (contrastRatio(candidate, against) >= target) return candidate;
    }
  }
  return darkenFirst ? "#000000" : "#FFFFFF";
}

/**
 * Ajusta un color de relleno (primario, secundario o acento) para que su texto
 * automático (blanco o casi negro) alcance `target`. Conserva el color del
 * texto actual: si es blanco oscurece el relleno y si es oscuro lo aclara.
 */
export function adjustForOnColor(color: string, target = MIN_TEXT_CONTRAST): string {
  const readable = (candidate: string) => contrastRatio(candidate, onColor(candidate)) >= target;
  if (readable(color)) return color;
  const hsl = hexToHsl(color);
  const whiteText = onColor(color) === "#FFFFFF";
  for (const direction of whiteText ? [-1, 1] : [1, -1]) {
    for (let step = 1; step <= 100; step++) {
      const l = hsl.l + direction * step;
      if (l < 0 || l > 100) break;
      const candidate = hslToHex({ ...hsl, l });
      if (readable(candidate)) return candidate;
    }
  }
  return color;
}

/* Armonías */

type HarmonyId = "analoga" | "complementaria" | "triadica" | "monocromatica";

// Desplazamiento de tono del secundario y del acento respecto del primario.
const HARMONIES: { id: HarmonyId; name: string; description: string; secondary: number; accent: number }[] = [
  { id: "analoga", name: "Análoga", description: "Tonos vecinos: tranquila y armoniosa.", secondary: -32, accent: 38 },
  {
    id: "complementaria",
    name: "Complementaria",
    description: "Tonos opuestos: más contraste y energía.",
    secondary: 180,
    accent: 205,
  },
  { id: "triadica", name: "Triádica", description: "Tres tonos equidistantes: variada y alegre.", secondary: 120, accent: 240 },
  { id: "monocromatica", name: "Monocromática", description: "Un solo tono en distintas intensidades.", secondary: 0, accent: 0 },
];

// Tono y saturación de respaldo cuando el color elegido es gris, casi blanco o casi negro.
const NEUTRAL_HUE = 28;
const NEUTRAL_SATURATION = 55;

function isAchromatic({ s, l }: Hsl): boolean {
  return s < 10 || l < 7 || l > 96;
}

/** Fondo claro y texto oscuro teñidos con el tono base, con contraste AAA garantizado. */
function lightBase(hue: number, saturation: number, tinted: boolean) {
  const bgSat = tinted ? clamp(saturation * 0.6, 18, 45) : clamp(saturation * 0.35, 8, 32);
  let background = hslToHex({ h: hue, s: bgSat, l: tinted ? 95.5 : 97 });
  if (relativeLuminance(background) < 0.86) background = hslToHex({ h: hue, s: bgSat, l: 98 });
  const text = adjustForContrast(
    hslToHex({ h: hue, s: clamp(saturation * 0.45, 12, 38), l: 13 }),
    background,
    10,
  );
  return { background, text };
}

/** Color de relleno legible con su texto automático y visible sobre el fondo. */
function fill(hue: number, saturation: number, lightness: number, background: string): string {
  let color = adjustForOnColor(hslToHex({ h: hue, s: saturation, l: lightness }));
  // Que no se pierda sobre el fondo (elementos gráficos: 3:1, salvo el acento que puede ser claro).
  if (lightness < 50 && contrastRatio(color, background) < 3) color = adjustForContrast(color, background, 3);
  return color;
}

function harmonyPalette(
  harmony: (typeof HARMONIES)[number],
  seed: string,
  role: ColorRole,
): ThemeColors {
  const seedHsl = hexToHsl(seed);
  const neutral = isAchromatic(seedHsl);
  const baseSat = neutral ? NEUTRAL_SATURATION : clamp(seedHsl.s, 30, 85);
  const isMono = harmony.id === "monocromatica";

  // Tono del primario según el rol del color elegido.
  let primaryHue = neutral ? NEUTRAL_HUE : seedHsl.h;
  if (!neutral && role === "secondary") primaryHue = seedHsl.h - harmony.secondary;
  if (!neutral && role === "accent") primaryHue = seedHsl.h - harmony.accent;

  const { background, text } = lightBase(primaryHue, baseSat, isMono);

  const palette: ThemeColors = {
    primary: fill(primaryHue, clamp(baseSat, 32, 70), 31, background),
    secondary: isMono
      ? fill(primaryHue, clamp(baseSat + 10, 40, 78), 44, background)
      : fill(primaryHue + harmony.secondary, clamp(baseSat, 40, 70), 40, background),
    accent: isMono
      ? fill(primaryHue, clamp(baseSat + 10, 45, 80), 66, background)
      : fill(primaryHue + harmony.accent, clamp(baseSat, 50, 72), 56, background),
    background,
    text,
  };

  // El color elegido se respeta en su rol; fondo y texto solo si son legibles.
  const normalized = normalizeHex(seed) ?? seed;
  if (role === "background") {
    if (relativeLuminance(normalized) >= 0.72) {
      palette.background = normalized;
      palette.text = adjustForContrast(palette.text, normalized, 10);
    }
  } else if (role === "text") {
    palette.text = adjustForContrast(normalized, palette.background, 7);
  } else {
    palette[role] = normalized;
  }
  return palette;
}

/**
 * Cuatro armonías generadas a partir de `seed` en el rol `role`. Siempre usan
 * fondo claro y texto oscuro con contraste alto.
 */
export function generateHarmonies(seed: string, role: ColorRole): SuggestedPalette[] {
  const color = normalizeHex(seed) ?? "#4D5B23";
  return HARMONIES.map((harmony) => ({
    id: `generada-${harmony.id}`,
    name: harmony.name,
    description: harmony.description,
    colors: harmonyPalette(harmony, color, role),
  }));
}

export const PRESET_SUGGESTIONS: SuggestedPalette[] = PRESET_PALETTES.map((preset) => ({
  id: `preset-${preset.id}`,
  name: preset.name,
  description:
    preset.id === "natural"
      ? "La paleta original del sitio."
      : preset.id === "oceano"
        ? "Azules profundos con naranja y dorado."
        : preset.id === "grafito"
          ? "Gris carbón con violeta y lima."
          : "Morado intenso con mandarina.",
  colors: preset.colors,
}));
