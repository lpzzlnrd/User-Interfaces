import { rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import { testDatabaseUrl, testUploadsDir } from "./config.js";

const migrationsFolder = fileURLToPath(new URL("../drizzle", import.meta.url));

// Crea la base de pruebas si hace falta y la deja con el esquema de las migraciones.
export default async function setup() {
  const url = new URL(testDatabaseUrl);
  const database = decodeURIComponent(url.pathname.slice(1));
  // Protección: nunca se recrea una base que no sea de pruebas.
  if (!database.endsWith("_test")) {
    throw new Error(`El nombre de la base de pruebas debe terminar en _test (se recibió "${database}")`);
  }

  const adminUrl = new URL(url);
  adminUrl.pathname = "/postgres";
  const admin = new pg.Client({ connectionString: adminUrl.toString() });
  try {
    await admin.connect();
  } catch (error) {
    throw new Error(
      `No se pudo conectar a PostgreSQL en ${url.host}. Levanta la base con "docker compose up -d db".`,
      { cause: error },
    );
  }
  try {
    const { rowCount } = await admin.query("select 1 from pg_database where datname = $1", [database]);
    if (!rowCount) {
      await admin.query(`create database "${database.replaceAll('"', '""')}"`);
    }
  } finally {
    await admin.end();
  }

  const pool = new pg.Pool({ connectionString: testDatabaseUrl });
  try {
    await pool.query("drop schema if exists drizzle cascade; drop schema public cascade; create schema public;");
    await migrate(drizzle({ client: pool }), { migrationsFolder });
  } finally {
    await pool.end();
  }

  await rm(testUploadsDir, { recursive: true, force: true });
  return async () => {
    await rm(testUploadsDir, { recursive: true, force: true });
  };
}
