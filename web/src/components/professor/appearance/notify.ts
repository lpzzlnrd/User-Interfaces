import { toast, type ExternalToast } from "sonner";
import { ApiError } from "@/lib/api/client";

// Con el panel abierto los avisos van donde no tapan sus botones: abajo a la
// izquierda en escritorio (sobre el sitio) y arriba en móvil (panel a pantalla completa).
function placement(): ExternalToast["position"] {
  if (typeof window === "undefined") return undefined;
  return window.matchMedia("(min-width: 640px)").matches ? "bottom-left" : "top-center";
}

type Options = Omit<ExternalToast, "position">;

/** Mensaje de la API como oración completa (la API los envía sin punto final). */
export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return "Ocurrió un error inesperado. Intenta de nuevo en unos segundos.";
  const message = error.message.trim();
  return /[.!?]$/.test(message) ? message : `${message}.`;
}

export const notify = {
  success: (title: string, options?: Options) => toast.success(title, { position: placement(), ...options }),
  warning: (title: string, options?: Options) =>
    toast.warning(title, { position: placement(), duration: 7000, ...options }),
  info: (title: string, options?: Options) => toast.info(title, { position: placement(), ...options }),
  error: (title: string, error: unknown, options?: Options) =>
    toast.error(title, {
      position: placement(),
      duration: 8000,
      description: errorMessage(error),
      ...options,
    }),
};
