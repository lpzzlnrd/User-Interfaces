import type { RequestHandler } from "express";
import { SESSION_COOKIE, type SessionUser, verifySessionToken } from "../lib/auth.js";
import { HttpError } from "../lib/errors.js";
import type { UserRole } from "../db/schema.js";

declare global {
  namespace Express {
    interface Request {
      user?: SessionUser;
    }
  }
}

const roleLabels: Record<UserRole, string> = {
  profesor: "el profesor",
  estudiante: "los estudiantes",
};

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token: unknown = req.cookies?.[SESSION_COOKIE];
  const user = typeof token === "string" ? await verifySessionToken(token) : null;
  if (!user) {
    throw new HttpError(401, "Inicia sesión para continuar");
  }
  req.user = user;
  next();
};

export function requireRole(role: UserRole): RequestHandler {
  return (req, _res, next) => {
    if (req.user?.role !== role) {
      throw new HttpError(403, `Esta acción solo está disponible para ${roleLabels[role]}`);
    }
    next();
  };
}

// Atajo para las rutas de edición.
export const requireProfessor = [requireAuth, requireRole("profesor")];
