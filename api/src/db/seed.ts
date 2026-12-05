import { ensureUploadDirs } from "../lib/uploads.js";
import { pool } from "./index.js";
import { runMigrations } from "./migrate.js";
import { seedDatabase } from "./seeder.js";

// npm run db:seed: idempotente, solo completa las tablas que estén vacías.
try {
  ensureUploadDirs();
  await runMigrations();
  const seeded = await seedDatabase();
  console.log(
    seeded.length > 0
      ? `Seed completado: ${seeded.join(", ")}`
      : "Seed sin cambios: todas las tablas ya tenían datos",
  );
} finally {
  await pool.end();
}
