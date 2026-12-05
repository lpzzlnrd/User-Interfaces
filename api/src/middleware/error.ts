import type { ErrorRequestHandler, RequestHandler, Response } from "express";
import { z } from "zod";
import { type FieldErrors, HttpError } from "../lib/errors.js";

const statusMessages: Record<number, string> = {
  400: "La solicitud no es válida",
  404: "Recurso no encontrado",
  413: "El contenido enviado es demasiado grande",
  415: "El formato del contenido no es compatible",
};

function sendError(res: Response, status: number, message: string, fields?: FieldErrors) {
  const hasFields = fields !== undefined && Object.keys(fields).length > 0;
  res.status(status).json({ error: hasFields ? { message, fields } : { message } });
}

export const notFoundHandler: RequestHandler = (_req, res) => {
  sendError(res, 404, "Recurso no encontrado");
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof HttpError) {
    sendError(res, error.status, error.message, error.fields);
    return;
  }

  if (error instanceof z.ZodError) {
    const fields: FieldErrors = {};
    let message = "Revisa los datos ingresados";
    for (const issue of error.issues) {
      if (issue.path.length === 0) {
        message = issue.message;
      } else {
        fields[String(issue.path[0])] ??= issue.message;
      }
    }
    sendError(res, 400, message, fields);
    return;
  }

  // Errores HTTP conocidos, por ejemplo un JSON mal formado o demasiado grande.
  const status = getStatus(error);
  if (status >= 500) {
    console.error(error);
    sendError(res, 500, "Error interno del servidor");
    return;
  }

  const isInvalidJson = (error as { type?: unknown }).type === "entity.parse.failed";
  sendError(
    res,
    status,
    isInvalidJson ? "El cuerpo de la solicitud no es un JSON válido" : (statusMessages[status] ?? "No se pudo procesar la solicitud"),
  );
};

function getStatus(error: unknown): number {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === "number" && status >= 400 && status < 600 ? status : 500;
}
