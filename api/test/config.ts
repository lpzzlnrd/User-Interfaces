import os from "node:os";
import path from "node:path";

// Base de pruebas aparte en el mismo PostgreSQL de docker compose (se crea si no existe).
export const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ?? "postgres://postgres:postgres@localhost:5433/metodos_cuantitativos_test";

export const testUploadsDir = path.join(os.tmpdir(), "metodos-cuantitativos-test-uploads");
