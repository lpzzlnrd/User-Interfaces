import { existsSync } from "node:fs";
import { readdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sql } from "drizzle-orm";
import request from "supertest";
import { app } from "../src/app.js";
import { db } from "../src/db/index.js";
import { seedDatabase } from "../src/db/seeder.js";
import { ensureUploadDirs, type UploadFolder, uploadsRoot } from "../src/lib/uploads.js";

const assetsDir = fileURLToPath(new URL("../seed/assets", import.meta.url));

// Deja la base y la carpeta de archivos como recién sembradas.
export async function resetDatabase() {
  await db.execute(
    sql`truncate table users, site_settings, fonts, course, units, topics, gallery_images restart identity cascade`,
  );
  await rm(uploadsRoot, { recursive: true, force: true });
  ensureUploadDirs();
  await seedDatabase();
}

export async function loginAs(role: "profesor" | "estudiante") {
  const agent = request.agent(app);
  await agent
    .post("/api/auth/login")
    .send({ email: `${role}@example.com`, password: `${role}123` })
    .expect(200);
  return agent;
}

// Ruta en disco de un archivo a partir de la URL pública que devuelve la API.
export function uploadPath(url: string) {
  return path.join(uploadsRoot, new URL(url).pathname.replace(/^\//, ""));
}

export function fileExists(url: string) {
  return existsSync(uploadPath(url));
}

export async function filesIn(folder: UploadFolder) {
  return readdir(path.join(uploadsRoot, folder));
}

export const sampleFont = () => readFile(path.join(assetsDir, "fonts/fraunces-latin-wght-normal.woff2"));
export const sampleImage = () => readFile(path.join(assetsDir, "images/galeria-03-calculadora.webp"));

// Archivo con la firma correcta y relleno hasta el tamaño pedido.
export function withSignature(signature: number[] | string, size = 256) {
  const head = typeof signature === "string" ? Buffer.from(signature, "latin1") : Buffer.from(signature);
  return Buffer.concat([head, Buffer.alloc(Math.max(0, size - head.length))]);
}

// Fuente sfnt mínima con una tabla fvar de un eje (wght por defecto) entre min y max.
export function variableFont(signature: number[] | string, min: number, max: number, axisTag = "wght") {
  const fvarOffset = 12 + 16;
  const fvarLength = 16 + 20;
  const data = Buffer.alloc(fvarOffset + fvarLength);
  withSignature(signature, 4).copy(data, 0);
  data.writeUInt16BE(1, 4); // numTables
  data.write("fvar", 12, "latin1");
  data.writeUInt32BE(fvarOffset, 20);
  data.writeUInt32BE(fvarLength, 24);
  data.writeUInt16BE(1, fvarOffset); // versión 1.0
  data.writeUInt16BE(16, fvarOffset + 4); // axesArrayOffset
  data.writeUInt16BE(2, fvarOffset + 6);
  data.writeUInt16BE(1, fvarOffset + 8); // axisCount
  data.writeUInt16BE(20, fvarOffset + 10); // axisSize
  const axis = fvarOffset + 16;
  data.write(axisTag, axis, "latin1");
  data.writeInt32BE(min * 65536, axis + 4);
  data.writeInt32BE(400 * 65536, axis + 8);
  data.writeInt32BE(max * 65536, axis + 12);
  return data;
}
