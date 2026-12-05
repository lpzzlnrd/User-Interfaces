import { z } from "zod";
import { HttpError } from "./errors.js";

const lowerFirst = (value: string) => value.charAt(0).toLowerCase() + value.slice(1);

// Texto recortado; `label` lleva artículo ("El título") para armar los mensajes.
export function text(label: string, max: number, { allowEmpty = false } = {}) {
  const schema = z
    .string({
      error: (issue) =>
        issue.input === undefined ? `Ingresa ${lowerFirst(label)}` : `${label} debe ser un texto`,
    })
    .trim()
    .max(max, `${label} no puede superar los ${max} caracteres`);
  return allowEmpty ? schema : schema.min(1, `Ingresa ${lowerFirst(label)}`);
}

export function email(label = "El correo") {
  return text(label, 160).toLowerCase().pipe(z.email("Ingresa un correo válido"));
}

// Los formularios multipart envían texto: "" y null cuentan como campo vacío
// (no como 0) y el resto se convierte a número.
function toNumberInput(value: unknown) {
  if (value === null) {
    return undefined;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed === "" ? undefined : Number(trimmed);
  }
  return value;
}

export function integer(label: string, min: number, max: number) {
  const range = `${label} debe estar entre ${min} y ${max}`;
  return z.preprocess(
    toNumberInput,
    z
      .number({
        error: (issue) =>
          issue.input === undefined ? `Ingresa ${lowerFirst(label)}` : `${label} debe ser un número`,
      })
      .int(`${label} debe ser un número entero`)
      .min(min, range)
      .max(max, range),
  );
}

const hasValues = (data: object) => Object.values(data).some((value) => value !== undefined);

// Versión parcial de un esquema para PUT/PATCH; exige al menos un campo.
export function partialUpdate<Shape extends z.ZodRawShape>(shape: Shape) {
  return z.object(shape).partial().refine(hasValues, "Envía al menos un dato para actualizar");
}

export const orderSchema = z.object({
  ids: z
    .array(z.number({ error: "Cada id debe ser un número" }).int().positive(), {
      error: "Envía la lista de ids en el nuevo orden",
    })
    .min(1, "La lista de ids no puede estar vacía")
    .refine((ids) => new Set(ids).size === ids.length, "La lista tiene ids repetidos"),
});

// La lista para reordenar debe traer exactamente los ids existentes.
export function assertSameIds(existing: number[], ids: number[], message: string) {
  const known = new Set(existing);
  if (existing.length !== ids.length || !ids.every((id) => known.has(id))) {
    throw new HttpError(400, message, { ids: message });
  }
}

const MAX_INT = 2_147_483_647;

// Un id que no es entero positivo no puede existir: se responde 404.
export function parseId(value: unknown, notFoundMessage: string): number {
  const id = typeof value === "string" && /^[1-9]\d{0,9}$/.test(value) ? Number(value) : NaN;
  if (!(id <= MAX_INT)) {
    throw new HttpError(404, notFoundMessage);
  }
  return id;
}
