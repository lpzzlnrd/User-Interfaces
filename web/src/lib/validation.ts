// Validaciones de formularios con mensajes en español (las mismas reglas que la API).
import type { Role } from "@/lib/api/types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PASSWORD_MIN = 8;

export type FieldErrors<T extends string> = Partial<Record<T, string>>;

export function validateEmail(email: string): string | undefined {
  const value = email.trim();
  if (!value) return "Escribe tu correo electrónico.";
  if (!EMAIL_PATTERN.test(value)) return "Escribe un correo válido, por ejemplo nombre@correo.com.";
  return undefined;
}

export function validateLogin(input: { email: string; password: string }) {
  const errors: FieldErrors<"email" | "password"> = {};
  const email = validateEmail(input.email);
  if (email) errors.email = email;
  if (!input.password) errors.password = "Escribe tu contraseña.";
  return errors;
}

export function validateRegister(input: {
  name: string;
  email: string;
  password: string;
  confirm: string;
  role: Role | "";
}) {
  const errors: FieldErrors<"name" | "email" | "password" | "confirm" | "role"> = {};
  const name = input.name.trim();
  if (!name) errors.name = "Escribe tu nombre completo.";
  else if (name.length < 2) errors.name = "El nombre debe tener al menos 2 caracteres.";
  else if (name.length > 80) errors.name = "El nombre puede tener hasta 80 caracteres.";

  const email = validateEmail(input.email);
  if (email) errors.email = email;

  if (!input.password) errors.password = "Crea una contraseña.";
  else if (input.password.length < PASSWORD_MIN)
    errors.password = `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres.`;

  if (!input.confirm) errors.confirm = "Repite la contraseña.";
  else if (input.confirm !== input.password) errors.confirm = "Las contraseñas no coinciden.";

  if (input.role !== "profesor" && input.role !== "estudiante") errors.role = "Elige cómo vas a usar el aula.";
  return errors;
}

export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean);
}
