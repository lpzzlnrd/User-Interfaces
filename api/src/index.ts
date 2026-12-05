import { app } from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./db/index.js";
import { runMigrations } from "./db/migrate.js";
import { seedIfEmpty } from "./db/seeder.js";
import { ensureUploadDirs } from "./lib/uploads.js";

ensureUploadDirs();

try {
  await runMigrations();
  const seeded = await seedIfEmpty();
  if (seeded.length > 0) {
    console.log(`Base vacía: se cargaron los datos iniciales (${seeded.join(", ")})`);
  }
} catch (error) {
  console.error("No se pudo preparar la base de datos:", error);
  process.exit(1);
}

const server = app.listen(env.PORT, (error) => {
  if (error) {
    throw error;
  }
  console.log(`API escuchando en el puerto ${env.PORT}`);
});

function shutdown() {
  server.close(() => {
    void pool.end().finally(() => process.exit(0));
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
