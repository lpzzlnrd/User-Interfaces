import type { Unit } from "@/lib/api/types";

export const FALLBACK_COURSE_NAME = "Métodos Cuantitativos";

export type SectionLink = { id: string; label: string };

// Orden de las secciones según la vista (el menú sigue el orden de la página).
export const PUBLIC_SECTIONS: SectionLink[] = [
  { id: "inicio", label: "Inicio" },
  { id: "materia", label: "La materia" },
  { id: "galeria", label: "Galería" },
  { id: "contenido", label: "Contenido" },
  { id: "contacto", label: "Contacto" },
];

export const CLASSROOM_SECTIONS: SectionLink[] = [
  { id: "inicio", label: "Inicio" },
  { id: "materia", label: "La materia" },
  { id: "contenido", label: "Contenido" },
  { id: "galeria", label: "Galería" },
  { id: "contacto", label: "Contacto" },
];

/** Sin datos de la materia solo quedan el inicio y el contacto del footer. */
export function availableSections(sections: SectionLink[], hasCourse: boolean): SectionLink[] {
  return hasCourse ? sections : sections.filter((s) => s.id === "inicio" || s.id === "contacto");
}

/** Unidades y temas ordenados por posición. */
export function sortUnits(units: Unit[]): Unit[] {
  return [...units]
    .sort((a, b) => a.position - b.position || a.number - b.number)
    .map((unit) => ({
      ...unit,
      topics: [...unit.topics].sort((a, b) => a.position - b.position),
    }));
}

export function courseStats(units: Unit[]) {
  const published = units.filter((unit) => unit.isPublished);
  return {
    total: units.length,
    published: published.length,
    topics: published.reduce((sum, unit) => sum + unit.topics.length, 0),
  };
}

export function unitAnchor(unit: Pick<Unit, "id">): string {
  return `unidad-${unit.id}`;
}

/** Desplaza hasta una sección respetando la preferencia de movimiento reducido. */
export function scrollToId(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  history.replaceState(null, "", `#${id}`);
}
