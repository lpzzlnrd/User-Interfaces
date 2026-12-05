import path from "node:path";
import { fileURLToPath } from "node:url";

export const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

// Base del sitio, solo para borrar al final las cuentas creadas por las pruebas.
export const DATABASE_URL =
  process.env.E2E_DATABASE_URL ?? "postgres://postgres:postgres@localhost:5433/metodos_cuantitativos";

export const E2E_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const REPO_DIR = path.resolve(E2E_DIR, "..");
export const STATE_FILE = path.join(E2E_DIR, "test-results", ".estado-inicial.json");

export const EXAMPLE_FONTS_DIR = path.join(REPO_DIR, "ejemplos", "fuentes");
export const SAMPLE_IMAGE = path.join(REPO_DIR, "api", "seed", "assets", "images", "galeria-07-rutas.webp");

export const DEMO_ACCOUNTS = {
  profesor: { email: "profesor@example.com", password: "profesor123", name: "Profesor Demo" },
  estudiante: { email: "estudiante@example.com", password: "estudiante123", name: "Estudiante Demo" },
} as const;

export type Role = keyof typeof DEMO_ACCOUNTS;

// Las cuentas de prueba usan este dominio para poder borrarlas al terminar.
export const TEST_EMAIL_DOMAIN = "e2e.example.com";

export function uniqueEmail(prefix: string) {
  const suffix = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return `${prefix}-${suffix}@${TEST_EMAIL_DOMAIN}`;
}

// Prefijo de todo lo que crean las pruebas (fotos, unidades, temas, tipografías).
export const TEST_PREFIX = "E2E";
