import { mkdirSync } from "node:fs";
import { app } from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./db/index.js";
import { runMigrations } from "./db/migrate.js";

mkdirSync(env.UPLOADS_DIR, { recursive: true });

try {
  await runMigrations();
} catch (error) {
  console.error("No se pudieron aplicar las migraciones:", error);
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
