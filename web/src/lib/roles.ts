// Datos de rol que también usa el cliente (sin dependencias del servidor).
import type { Role } from "@/lib/api/types";

export type Session = {
  userId: string;
  name: string;
  role: Role;
};

export const ROLE_LABEL: Record<Role, string> = {
  profesor: "Profesor",
  estudiante: "Estudiante",
};

export function homeForRole(role: Role): string {
  return role === "profesor" ? "/profesor" : "/estudiante";
}

/** Solo permite volver a rutas internas que correspondan al rol. */
export function safeRedirect(next: string | null | undefined, role: Role): string {
  const home = homeForRole(role);
  if (!next || !next.startsWith("/") || next.startsWith("//")) return home;
  return next === home || next.startsWith(`${home}/`) || next.startsWith(`${home}?`)
    ? next
    : home;
}
