// Validación local de archivos de tipografía (las mismas reglas que la API)
// y utilidades de presentación para el formulario.
import type { FontFormat } from "@/lib/api/types";
import { TYPE_SCALE_LIMITS, type TypeScale } from "@/lib/theme";

export const FONT_EXTENSIONS = ["ttf", "otf", "woff", "woff2"] as const;
export const FONT_ACCEPT = ".ttf,.otf,.woff,.woff2";
export const FONT_MAX_BYTES = 5 * 1024 * 1024;
export const MAX_FONTS = 3;
export const READABLE_PARAGRAPH = 16;

export const FORMAT_LABEL: Record<FontFormat, string> = {
  woff2: "WOFF2",
  woff: "WOFF",
  truetype: "TTF",
  opentype: "OTF",
};

type FontExtension = (typeof FONT_EXTENSIONS)[number];

const ascii = (value: string) => [...value].map((char) => char.charCodeAt(0));

// Firmas (primeros bytes) de cada formato y las extensiones que se aceptan con ellas.
const SIGNATURES: { format: FontFormat; bytes: number[]; extensions: FontExtension[] }[] = [
  { format: "woff2", bytes: ascii("wOF2"), extensions: ["woff2"] },
  { format: "woff", bytes: ascii("wOFF"), extensions: ["woff"] },
  { format: "opentype", bytes: ascii("OTTO"), extensions: ["otf", "ttf"] },
  { format: "truetype", bytes: [0x00, 0x01, 0x00, 0x00], extensions: ["ttf", "otf"] },
  { format: "truetype", bytes: ascii("true"), extensions: ["ttf", "otf"] },
];

export function extensionOf(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot === -1 ? "" : fileName.slice(dot + 1).toLowerCase();
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, "")} MB`;
}

export type FontFileCheck =
  | { ok: true; format: FontFormat }
  | { ok: false; message: string };

/** Revisa extensión, tamaño y firma del archivo antes de enviarlo. */
export async function checkFontFile(file: File): Promise<FontFileCheck> {
  const extension = extensionOf(file.name);
  if (!(FONT_EXTENSIONS as readonly string[]).includes(extension)) {
    return {
      ok: false,
      message: `«${file.name}» no es un archivo de tipografía. Elige uno .ttf, .otf, .woff o .woff2.`,
    };
  }
  if (file.size === 0) {
    return { ok: false, message: "El archivo está vacío. Descárgalo de nuevo e inténtalo otra vez." };
  }
  if (file.size > FONT_MAX_BYTES) {
    return {
      ok: false,
      message: `El archivo pesa ${formatBytes(file.size)} y el máximo es 5 MB. Prueba con la versión .woff2 de la fuente, que suele pesar mucho menos.`,
    };
  }
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  const signature = SIGNATURES.find(
    (candidate) =>
      candidate.extensions.includes(extension as FontExtension) &&
      candidate.bytes.every((byte, index) => head[index] === byte),
  );
  if (!signature) {
    return {
      ok: false,
      message: `El contenido no corresponde a una tipografía .${extension} válida. Descarga la fuente otra vez o prueba con otro archivo.`,
    };
  }
  return { ok: true, format: signature.format };
}

const NOISE_WORDS = new Set([
  "latin",
  "ext",
  "cyrillic",
  "greek",
  "vietnamese",
  "normal",
  "regular",
  "italic",
  "roman",
  "webfont",
  "web",
  "vf",
  "variable",
  "wght",
  "thin",
  "extralight",
  "light",
  "book",
  "medium",
  "semibold",
  "bold",
  "extrabold",
  "black",
  "subset",
]);

/** Propone un nombre legible a partir del archivo: "merriweather-latin-400.woff2" → "Merriweather". */
export function suggestFontName(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, "");
  const words = base
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(/[\s_\-.]+/)
    .filter(Boolean);
  const kept: string[] = [];
  for (const word of words) {
    if (NOISE_WORDS.has(word.toLowerCase()) || /^\d+$/.test(word)) break;
    kept.push(word);
  }
  const name = (kept.length > 0 ? kept : words)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
  return name.slice(0, 60);
}

/* Tamaños */

export type SizeKey = keyof TypeScale;
export type SizeDraft = Record<SizeKey, string>;

export const SIZE_FIELDS: { key: SizeKey; label: string; example: string }[] = [
  { key: "title", label: "Título", example: "Encabezado principal" },
  { key: "subtitle", label: "Subtítulo", example: "Subtítulos y destacados" },
  { key: "paragraph", label: "Párrafo", example: "Texto de lectura" },
];

export const SIZE_PRESETS: { id: string; label: string; scale: TypeScale }[] = [
  { id: "chico", label: "Chico", scale: { title: 40, subtitle: 20, paragraph: 16 } },
  { id: "normal", label: "Normal", scale: { title: 56, subtitle: 22, paragraph: 17 } },
  { id: "grande", label: "Grande", scale: { title: 68, subtitle: 28, paragraph: 20 } },
];

const SIZE_NOUN: Record<SizeKey, string> = {
  title: "El título",
  subtitle: "El subtítulo",
  paragraph: "El párrafo",
};

export function toSizeDraft(scale: TypeScale): SizeDraft {
  return { title: String(scale.title), subtitle: String(scale.subtitle), paragraph: String(scale.paragraph) };
}

/** Error de un tamaño en lenguaje llano, o undefined si es válido. */
export function sizeError(key: SizeKey, raw: string): string | undefined {
  const { min, max } = TYPE_SCALE_LIMITS[key];
  if (raw.trim() === "") return `Escribe un tamaño entre ${min} y ${max} px.`;
  const value = Number(raw);
  if (!Number.isFinite(value)) return "Escribe solo números.";
  if (!Number.isInteger(value)) return "Usa un número entero, sin decimales.";
  if (value < min || value > max) return `${SIZE_NOUN[key]} debe estar entre ${min} y ${max} px.`;
  return undefined;
}

export function sizeErrors(draft: SizeDraft): Partial<Record<SizeKey, string>> {
  const errors: Partial<Record<SizeKey, string>> = {};
  for (const { key } of SIZE_FIELDS) {
    const error = sizeError(key, draft[key]);
    if (error) errors[key] = error;
  }
  return errors;
}

/** Escala válida o null si algún tamaño tiene error. */
export function parseSizes(draft: SizeDraft): TypeScale | null {
  return Object.keys(sizeErrors(draft)).length > 0
    ? null
    : { title: Number(draft.title), subtitle: Number(draft.subtitle), paragraph: Number(draft.paragraph) };
}

export type ScaleAdvice = { hierarchy: boolean; smallParagraph: boolean };

/** Sugerencias de lectura: jerarquía título > subtítulo > párrafo y párrafo de al menos 16 px. */
export function scaleAdvice(scale: TypeScale | null): ScaleAdvice {
  if (!scale) return { hierarchy: false, smallParagraph: false };
  return {
    hierarchy: !(scale.title > scale.subtitle && scale.subtitle > scale.paragraph),
    smallParagraph: scale.paragraph < READABLE_PARAGRAPH,
  };
}

// Palabras y familias conocidas sin serifa (heurística por nombre).
const SANS_HINT =
  /\b(sans|grotesk|grotesque|gothic|mono|hyperlegible|atkinson|inter|roboto|arial|helvetica|verdana|lato|montserrat|poppins|nunito|raleway|fredoka|rubik|manrope|outfit|figtree|ubuntu|oswald|quicksand|karla|barlow|mulish|archivo|space)\b/i;

/** Heurística por nombre: ¿parece una fuente sin serifa? */
export function looksSansSerif(name: string): boolean {
  return SANS_HINT.test(name.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_.]/g, " "));
}
