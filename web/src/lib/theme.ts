// Funciones puras de color y tema. No tocan el DOM, así que sirven en el
// servidor, en el cliente y en el módulo de apariencia del profesor.

export type ThemeColors = {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  text: string;
};

export type ColorRole = keyof ThemeColors;

export type TypeScale = {
  title: number;
  subtitle: number;
  paragraph: number;
};

export type ThemeFontFace = {
  family: string;
  url: string;
  format: string;
  weightRange: string;
};

export type Rgb = { r: number; g: number; b: number };
export type Hsl = { h: number; s: number; l: number };

export const COLOR_ROLES: ColorRole[] = [
  "primary",
  "secondary",
  "accent",
  "background",
  "text",
];

export const DEFAULT_COLORS: ThemeColors = {
  primary: "#4D5B23",
  secondary: "#A8482A",
  accent: "#D9A441",
  background: "#FAF6EE",
  text: "#2B2118",
};

export const PRESET_PALETTES: { id: string; name: string; colors: ThemeColors }[] = [
  { id: "natural", name: "Natural cálida", colors: DEFAULT_COLORS },
  {
    id: "oceano",
    name: "Océano",
    colors: {
      primary: "#1F4E79",
      secondary: "#C2410C",
      accent: "#F0B429",
      background: "#F5F9FC",
      text: "#10243A",
    },
  },
  {
    id: "grafito",
    name: "Grafito",
    colors: {
      primary: "#2F3E46",
      secondary: "#6B4E9B",
      accent: "#B8D834",
      background: "#F6F7F5",
      text: "#1B1F21",
    },
  },
  {
    id: "uva",
    name: "Uva y mandarina",
    colors: {
      primary: "#5B2A86",
      secondary: "#C2410C",
      accent: "#F59E0B",
      background: "#FBF8FE",
      text: "#241533",
    },
  },
];

export const DEFAULT_TYPE_SCALE: TypeScale = { title: 56, subtitle: 22, paragraph: 17 };

export const TYPE_SCALE_LIMITS: Record<keyof TypeScale, { min: number; max: number }> = {
  title: { min: 24, max: 96 },
  subtitle: { min: 14, max: 48 },
  paragraph: { min: 12, max: 28 },
};

export const SERIF_FALLBACK =
  'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif';

const WHITE = "#FFFFFF";
const NEAR_BLACK = "#121212";
const BLACK = "#000000";
const DANGER_BASE = "#B42318";

/* Hex */

const HEX_INPUT = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const HEX_STRICT = /^#[0-9a-f]{6}$/i;

/** Acepta "abc", "#abc", "aabbcc" o "#aabbcc" y devuelve "#AABBCC", o null si no es válido. */
export function normalizeHex(value: string): string | null {
  const match = HEX_INPUT.exec(value.trim());
  if (!match) return null;
  let digits = match[1];
  if (digits.length === 3) {
    digits = digits
      .split("")
      .map((d) => d + d)
      .join("");
  }
  return `#${digits.toUpperCase()}`;
}

/** Formato exacto que guarda la base de datos: #RRGGBB. */
export function isHexColor(value: string): boolean {
  return HEX_STRICT.test(value);
}

export function hexToRgb(hex: string): Rgb {
  const normalized = normalizeHex(hex) ?? BLACK;
  const n = parseInt(normalized.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const channel = (c: number) =>
    Math.round(Math.min(255, Math.max(0, c)))
      .toString(16)
      .padStart(2, "0");
  return `#${channel(r)}${channel(g)}${channel(b)}`.toUpperCase();
}

export function hexToHsl(hex: string): Hsl {
  const { r, g, b } = hexToRgb(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: l * 100 };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: h * 60, s: s * 100, l: l * 100 };
}

export function hslToHex({ h, s, l }: Hsl): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.min(100, Math.max(0, s)) / 100;
  const lig = Math.min(100, Math.max(0, l)) / 100;
  const k = (n: number) => (n + hue / 30) % 12;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n: number) => lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex({ r: f(0) * 255, g: f(8) * 255, b: f(4) * 255 });
}

/* Mezcla y contraste */

/** Mezcla `from` hacia `to`; amount = 0 devuelve `from`, amount = 1 devuelve `to`. */
export function mix(from: string, to: string, amount: number): string {
  const t = Math.min(1, Math.max(0, amount));
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  return rgbToHex({
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  });
}

/** Luminancia relativa según WCAG 2.x. */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const linear = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** Razón de contraste WCAG entre dos colores (de 1 a 21). */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [light, dark] = la > lb ? [la, lb] : [lb, la];
  return (light + 0.05) / (dark + 0.05);
}

export type ContrastLevel = "AAA" | "AA" | "AA-large" | "fail";

/** AA exige 4.5 para texto normal y 3 para texto grande o elementos gráficos. */
export function contrastLevel(ratio: number): ContrastLevel {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA-large";
  return "fail";
}

/** Texto blanco o casi negro, el que contraste más sobre `background`. */
export function onColor(background: string): string {
  return contrastRatio(background, WHITE) >= contrastRatio(background, NEAR_BLACK)
    ? WHITE
    : NEAR_BLACK;
}

/**
 * Acerca `color` hacia `strong` en pasos de 10 % hasta alcanzar `minRatio`
 * sobre `background`. Si no lo logra, devuelve `strong`.
 */
export function legible(
  color: string,
  strong: string,
  background: string,
  minRatio = 4.6,
): string {
  for (let step = 0; step <= 10; step++) {
    const candidate = mix(color, strong, step / 10);
    if (contrastRatio(candidate, background) >= minRatio) return candidate;
  }
  return strong;
}

/* Derivados */

export type DerivedColors = {
  surface: string;
  raised: string;
  border: string;
  input: string;
  muted: string;
  hover: string;
  onPrimary: string;
  onSecondary: string;
  onAccent: string;
  primaryText: string;
  secondaryText: string;
  dark: string;
  onDark: string;
  onDarkMuted: string;
  ring: string;
  ringOnDark: string;
  danger: string;
  scheme: "light" | "dark";
};

export function deriveColors(colors: ThemeColors): DerivedColors {
  const { primary, secondary, accent, background, text } = colors;
  const isLight = relativeLuminance(background) > 0.3;

  const surface = mix(background, text, 0.06);
  const border = mix(background, text, 0.18);
  const raised = isLight ? mix(background, WHITE, 0.6) : mix(background, text, 0.1);
  const dark = isLight ? text : mix(background, BLACK, 0.5);
  const onDark = onColor(dark);
  const primaryText = legible(primary, text, surface);

  return {
    surface,
    raised,
    border,
    // Bordes de campos con al menos 3:1 (WCAG 1.4.11).
    input: legible(border, text, background, 3),
    muted: legible(mix(text, background, 0.3), text, surface),
    hover: mix(background, primary, 0.1),
    onPrimary: onColor(primary),
    onSecondary: onColor(secondary),
    onAccent: onColor(accent),
    primaryText,
    secondaryText: legible(secondary, text, surface),
    dark,
    onDark,
    onDarkMuted: legible(mix(onDark, dark, 0.3), onDark, dark),
    ring: primaryText,
    ringOnDark: contrastRatio(accent, dark) >= 3 ? accent : onDark,
    danger: legible(DANGER_BASE, text, background),
    scheme: isLight ? "light" : "dark",
  };
}

/* Tipografía */

const FONT_FAMILY = /^[A-Za-z0-9_-]{1,40}$/;
// URL del servidor de imágenes (http://localhost:8500/fonts/...); solo caracteres que no
// puedan cerrar el url("...") de la regla CSS.
const FONT_URL = /^https?:\/\/[A-Za-z0-9.-]+(?::\d{1,5})?\/[A-Za-z0-9._~\/-]+$/;
// Peso o rango de pesos de CSS (1 a 1000), por ejemplo "400" o "100 900".
const FONT_WEIGHT = /^(?:1000|[1-9]\d{0,2})(?: (?:1000|[1-9]\d{0,2}))?$/;
const FONT_FORMATS = new Set(["woff2", "woff", "truetype", "opentype"]);

function isSafeFontFace(font: ThemeFontFace): boolean {
  return (
    FONT_FAMILY.test(font.family) &&
    FONT_URL.test(font.url) &&
    FONT_FORMATS.has(font.format) &&
    FONT_WEIGHT.test(font.weightRange)
  );
}

/** Pila de fuentes: la activa primero y el respaldo serif del sistema. */
export function fontStack(family?: string | null): string {
  return family && FONT_FAMILY.test(family) ? `"${family}", ${SERIF_FALLBACK}` : SERIF_FALLBACK;
}

/** Regla @font-face para una fuente subida. Devuelve "" si los datos no son seguros. */
export function fontFaceRule(font: ThemeFontFace): string {
  if (!isSafeFontFace(font)) return "";
  return `@font-face{font-family:"${font.family}";src:url("${font.url}") format("${font.format}");font-weight:${font.weightRange};font-style:normal;font-display:swap}`;
}

export function clampTypeScale(scale: TypeScale): TypeScale {
  const clamp = (key: keyof TypeScale) => {
    const { min, max } = TYPE_SCALE_LIMITS[key];
    const value = Number.isFinite(scale[key]) ? Math.round(scale[key]) : DEFAULT_TYPE_SCALE[key];
    return Math.min(max, Math.max(min, value));
  };
  return { title: clamp("title"), subtitle: clamp("subtitle"), paragraph: clamp("paragraph") };
}

/* Variables CSS */

/**
 * Variables CSS del tema. Los tamaños van sin unidad (px de diseño):
 * globals.css los convierte en rem y aplica el escalado fluido en móvil.
 */
export function themeVariables(
  colors: ThemeColors,
  scale: TypeScale = DEFAULT_TYPE_SCALE,
  fontFamily?: string | null,
): Record<string, string> {
  const safe: ThemeColors = { ...DEFAULT_COLORS };
  for (const role of COLOR_ROLES) {
    const value = normalizeHex(colors[role] ?? "");
    if (value) safe[role] = value;
  }
  const d = deriveColors(safe);
  const sizes = clampTypeScale(scale);

  return {
    "--theme-primary": safe.primary,
    "--theme-secondary": safe.secondary,
    "--theme-accent": safe.accent,
    "--theme-background": safe.background,
    "--theme-text": safe.text,
    "--theme-surface": d.surface,
    "--theme-raised": d.raised,
    "--theme-border": d.border,
    "--theme-input": d.input,
    "--theme-muted": d.muted,
    "--theme-hover": d.hover,
    "--theme-on-primary": d.onPrimary,
    "--theme-on-secondary": d.onSecondary,
    "--theme-on-accent": d.onAccent,
    "--theme-primary-text": d.primaryText,
    "--theme-secondary-text": d.secondaryText,
    "--theme-dark": d.dark,
    "--theme-on-dark": d.onDark,
    "--theme-on-dark-muted": d.onDarkMuted,
    "--theme-ring": d.ring,
    "--theme-ring-on-dark": d.ringOnDark,
    "--theme-danger": d.danger,
    "--theme-scheme": d.scheme,
    "--font-body": fontStack(fontFamily),
    "--fs-title": String(sizes.title),
    "--fs-subtitle": String(sizes.subtitle),
    "--fs-paragraph": String(sizes.paragraph),
  };
}

/** Solo las variables de color (--theme-*), para la vista previa de una paleta. */
export function colorVariables(colors: ThemeColors): Record<string, string> {
  return Object.fromEntries(
    Object.entries(themeVariables(colors)).filter(([name]) => name.startsWith("--theme-")),
  );
}

/** Solo las variables de tipografía (fuente y tamaños), para la vista previa de una fuente. */
export function typographyVariables(
  fontFamily: string | null,
  scale: TypeScale = DEFAULT_TYPE_SCALE,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(themeVariables(DEFAULT_COLORS, scale, fontFamily)).filter(
      ([name]) => name === "--font-body" || name.startsWith("--fs-"),
    ),
  );
}

export function cssVariablesBlock(vars: Record<string, string>, selector = ":root"): string {
  const body = Object.entries(vars)
    .map(([name, value]) => `${name}:${value}`)
    .join(";");
  return `${selector}{${body}}`;
}

/** Hoja de estilo completa del tema: @font-face de la fuente activa y variables. */
export function themeStyleSheet(options: {
  colors: ThemeColors;
  scale?: TypeScale;
  font?: ThemeFontFace | null;
}): string {
  const face = options.font ? fontFaceRule(options.font) : "";
  const family = face ? options.font?.family : null;
  const css = face + cssVariablesBlock(themeVariables(options.colors, options.scale, family));
  // Evita que un valor cierre la etiqueta <style>.
  return css.replace(/</g, "\\3C ");
}
