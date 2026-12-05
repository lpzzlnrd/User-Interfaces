import { CloudOff } from "lucide-react";
import { EmptyState } from "./empty-state";
import { RetryButton } from "./retry-button";

/** Estado de error cuando la API no entrega la materia. */
export function CourseUnavailable() {
  return (
    <section id="inicio" aria-labelledby="sin-datos-titulo" className="flex-1 pt-32 pb-20">
      <div className="wrap">
        <h1 id="sin-datos-titulo" className="sr-only">
          Contenido no disponible
        </h1>
        <EmptyState
          icon={CloudOff}
          title="No pudimos cargar la materia"
          description="El servidor no respondió. Revisa tu conexión o vuelve a intentarlo en unos minutos."
          action={<RetryButton />}
        />
      </div>
    </section>
  );
}
