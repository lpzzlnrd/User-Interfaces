import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { RequestHandler } from "express";
import multer from "multer";
import { env } from "../config/env.js";
import type { FontFormat } from "../db/schema.js";
import { HttpError, fieldError } from "./errors.js";

const MB = 1024 * 1024;
export const FONT_MAX_BYTES = 5 * MB;
export const IMAGE_MAX_BYTES = 8 * MB;

export const uploadsRoot = path.resolve(env.UPLOADS_DIR);
export const uploadFolders = ["fonts", "gallery", "banner"] as const;
export type UploadFolder = (typeof uploadFolders)[number];

export function ensureUploadDirs() {
  for (const folder of uploadFolders) {
    mkdirSync(path.join(uploadsRoot, folder), { recursive: true });
  }
}

// En la base se guarda la ruta relativa (fonts/abc.woff2); los archivos los sirve
// el contenedor media, así que la API devuelve su URL absoluta.
export function uploadUrl(relativePath: string) {
  return `${env.MEDIA_URL}/${relativePath}`;
}

export async function saveUpload(folder: UploadFolder, extension: string, data: Buffer) {
  const relativePath = `${folder}/${randomUUID()}.${extension}`;
  await writeFile(path.join(uploadsRoot, relativePath), data, { flag: "wx" });
  return relativePath;
}

export async function removeUpload(relativePath: string | null | undefined) {
  if (!relativePath) {
    return;
  }
  const absolute = path.resolve(uploadsRoot, relativePath);
  if (!absolute.startsWith(uploadsRoot + path.sep)) {
    return;
  }
  await rm(absolute, { force: true }).catch((error: unknown) => {
    console.error(`No se pudo borrar el archivo ${relativePath}:`, error);
  });
}

// Multer en memoria: el archivo solo se escribe en disco después de validarlo.
function singleFileUpload(field: string, maxBytes: number, tooLargeMessage: string): RequestHandler {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxBytes, files: 1, fields: 10, fieldSize: 8 * 1024, parts: 11 },
  }).single(field);

  return (req, res, next) => {
    upload(req, res, (error: unknown) => {
      if (!error) {
        next();
      } else if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
        next(fieldError(field, tooLargeMessage));
      } else if (error instanceof multer.MulterError && error.code === "LIMIT_UNEXPECTED_FILE") {
        next(new HttpError(400, `Envía un solo archivo en el campo "${field}"`));
      } else {
        next(new HttpError(400, "No se pudo leer el formulario enviado"));
      }
    });
  };
}

export const fontUpload = singleFileUpload("file", FONT_MAX_BYTES, "La tipografía no puede pesar más de 5 MB");
export const imageUpload = singleFileUpload("image", IMAGE_MAX_BYTES, "La imagen no puede pesar más de 8 MB");

const ascii = (value: string) => [...value].map((char) => char.charCodeAt(0));

function startsWith(data: Buffer, bytes: number[], offset = 0) {
  return data.length >= offset + bytes.length && bytes.every((byte, i) => data[offset + i] === byte);
}

function extensionOf(filename: string) {
  return path.extname(filename).slice(1).toLowerCase();
}

// Firmas (magic bytes) de cada formato y las extensiones que se aceptan con ellas.
const fontSignatures: { format: FontFormat; bytes: number[]; extensions: string[] }[] = [
  { format: "woff2", bytes: ascii("wOF2"), extensions: ["woff2"] },
  { format: "woff", bytes: ascii("wOFF"), extensions: ["woff"] },
  { format: "opentype", bytes: ascii("OTTO"), extensions: ["otf", "ttf"] },
  { format: "truetype", bytes: [0x00, 0x01, 0x00, 0x00], extensions: ["ttf", "otf"] },
  { format: "truetype", bytes: ascii("true"), extensions: ["ttf", "otf"] },
];

const imageSignatures: { extension: string; extensions: string[]; matches: (data: Buffer) => boolean }[] = [
  { extension: "jpg", extensions: ["jpg", "jpeg"], matches: (data) => startsWith(data, [0xff, 0xd8, 0xff]) },
  {
    extension: "png",
    extensions: ["png"],
    matches: (data) => startsWith(data, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  },
  {
    extension: "webp",
    extensions: ["webp"],
    matches: (data) => startsWith(data, ascii("RIFF")) && startsWith(data, ascii("WEBP"), 8),
  },
];

const FONT_TYPE_MESSAGE = "La tipografía debe ser un archivo .ttf, .otf, .woff o .woff2 válido";
const IMAGE_TYPE_MESSAGE = "La imagen debe ser un archivo JPG, PNG o WebP válido";

export function assertFontFile(file: Express.Multer.File | undefined) {
  if (!file) {
    throw fieldError("file", "Selecciona el archivo de la tipografía");
  }
  const extension = extensionOf(file.originalname);
  const signature = fontSignatures.find(
    (candidate) => candidate.extensions.includes(extension) && startsWith(file.buffer, candidate.bytes),
  );
  if (!signature) {
    throw fieldError("file", FONT_TYPE_MESSAGE);
  }
  return { format: signature.format, extension, data: file.buffer };
}

export function assertImageFile(file: Express.Multer.File | undefined) {
  if (!file) {
    throw fieldError("image", "Selecciona una imagen");
  }
  const extension = extensionOf(file.originalname);
  const signature = imageSignatures.find(
    (candidate) => candidate.extensions.includes(extension) && candidate.matches(file.buffer),
  );
  if (!signature) {
    throw fieldError("image", IMAGE_TYPE_MESSAGE);
  }
  return { extension: signature.extension, data: file.buffer };
}
