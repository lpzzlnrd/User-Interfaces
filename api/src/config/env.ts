import { existsSync } from "node:fs";
import { z } from "zod";

// En desarrollo se puede usar un archivo api/.env; las variables ya definidas tienen prioridad.
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z
    .string()
    .min(1)
    .default("postgres://postgres:postgres@localhost:5433/metodos_cuantitativos"),
  CORS_ORIGIN: z.string().min(1).default("http://localhost:3000"),
  // Debe coincidir con el de la web, que verifica el mismo JWT.
  JWT_SECRET: z.string().min(32).default("dev-secret-metodos-cuantitativos"),
  // Solo con HTTPS; en local todo corre sobre http://localhost.
  COOKIE_SECURE: z.stringbool().default(false),
  UPLOADS_DIR: z.string().min(1).default("uploads"),
  // URL pública del servidor de imágenes (contenedor media), que publica UPLOADS_DIR.
  MEDIA_URL: z
    .url({ protocol: /^https?$/ })
    .default("http://localhost:8500")
    .transform((url) => url.replace(/\/+$/, "")),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(`Variables de entorno inválidas:\n${z.prettifyError(parsed.error)}`);
  process.exit(1);
}

export const env = parsed.data;
