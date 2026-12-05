import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "../config/env.js";
import * as schema from "./schema.js";

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  connectionTimeoutMillis: 5000,
});

// Evita que un error en una conexión inactiva detenga el proceso.
pool.on("error", (error) => {
  console.error("Error en el pool de PostgreSQL:", error);
});

export const db = drizzle({ client: pool, schema });
