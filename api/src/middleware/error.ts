import type { ErrorRequestHandler, RequestHandler } from "express";
import { z } from "zod";

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Recurso no encontrado" });
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof z.ZodError) {
    res.status(400).json({ error: "Datos inválidos", details: z.flattenError(error) });
    return;
  }

  const status = getStatus(error);

  if (status >= 500) {
    console.error(error);
  }

  res.status(status).json({
    error: status < 500 && error instanceof Error ? error.message : "Error interno del servidor",
  });
};

// Respeta el código de estado de errores HTTP conocidos (por ejemplo, JSON mal formado).
function getStatus(error: unknown): number {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === "number" && status >= 400 && status < 600 ? status : 500;
}
