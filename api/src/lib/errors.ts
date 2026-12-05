export type FieldErrors = Record<string, string>;

export class HttpError extends Error {
  readonly status: number;
  readonly fields?: FieldErrors;

  constructor(status: number, message: string, fields?: FieldErrors) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.fields = fields;
  }
}

// Error de validación asociado a un campo del formulario.
export function fieldError(field: string, message: string) {
  return new HttpError(400, message, { [field]: message });
}

// Código de PostgreSQL, también cuando Drizzle lo envuelve en DrizzleQueryError.
export function pgErrorCode(error: unknown): string | undefined {
  let current = error;
  while (current && typeof current === "object") {
    const code = (current as { code?: unknown }).code;
    if (typeof code === "string") {
      return code;
    }
    current = (current as { cause?: unknown }).cause;
  }
  return undefined;
}
