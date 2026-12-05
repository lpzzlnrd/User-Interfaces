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

export function fileExists(url: string) {
  return existsSync(path.join(uploadsRoot, url.replace(/^\/uploads\//, "")));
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
