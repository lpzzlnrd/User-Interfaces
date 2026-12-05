// Validación local de imágenes (las mismas reglas que la API: JPG, PNG o WebP de hasta 8 MB).
import { extensionOf, formatBytes } from "@/lib/font-file";

export const IMAGE_ACCEPT = ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";
export const IMAGE_MAX_BYTES = 8 * 1024 * 1024;

const ascii = (value: string) => [...value].map((char) => char.charCodeAt(0));
const startsWith = (head: Uint8Array, bytes: number[], offset = 0) =>
  bytes.every((byte, index) => head[offset + index] === byte);

const SIGNATURES: { extensions: string[]; matches: (head: Uint8Array) => boolean }[] = [
  { extensions: ["jpg", "jpeg"], matches: (head) => startsWith(head, [0xff, 0xd8, 0xff]) },
  { extensions: ["png"], matches: (head) => startsWith(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
  {
    extensions: ["webp"],
    matches: (head) => startsWith(head, ascii("RIFF")) && startsWith(head, ascii("WEBP"), 8),
  },
];

export type ImageFileCheck = { ok: true } | { ok: false; message: string };

/** Revisa extensión, tamaño y firma del archivo antes de enviarlo. */
export async function checkImageFile(file: File): Promise<ImageFileCheck> {
  const extension = extensionOf(file.name);
  const signature = SIGNATURES.find((candidate) => candidate.extensions.includes(extension));
  if (!signature) {
    return {
      ok: false,
      message: `«${file.name}» no es una imagen compatible. Elige una foto JPG, PNG o WebP.`,
    };
  }
  if (file.size === 0) {
    return { ok: false, message: "El archivo está vacío. Elige otra imagen." };
  }
  if (file.size > IMAGE_MAX_BYTES) {
    return {
      ok: false,
      message: `La imagen pesa ${formatBytes(file.size)} y el máximo es 8 MB. Redúcela o expórtala como WebP o JPG.`,
    };
  }
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!signature.matches(head)) {
    return {
      ok: false,
      message: `El contenido no corresponde a una imagen .${extension} válida. Prueba con otro archivo.`,
    };
  }
  return { ok: true };
}

/** Título sugerido a partir del nombre del archivo ("foto_clase-02.jpg" → "Foto clase 02"). */
export function suggestImageTitle(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, "").replace(/[_\-.]+/g, " ").replace(/\s+/g, " ").trim();
  if (!base || /^(img|dsc|image|photo|foto)?\s?\d+$/i.test(base)) return "";
  const title = base.charAt(0).toUpperCase() + base.slice(1);
  return title.slice(0, 80);
}
