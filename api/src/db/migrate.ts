import path from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db } from "./index.js";

// Resuelve api/drizzle tanto desde src/ (tsx) como desde dist/ (build).
const migrationsFolder = path.resolve(import.meta.dirname, "../../drizzle");

export async function runMigrations() {
  await migrate(db, { migrationsFolder });
}
