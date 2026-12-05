import type { ColorRole } from "@/lib/theme";

/** Nombre y uso de cada rol de color, en el orden en que se muestran. */
export const COLOR_ROLE_INFO: Record<ColorRole, { label: string; description: string }> = {
  primary: {
    label: "Primario",
    description: "Botones principales, enlaces, íconos y la sección activa del menú.",
  },
  secondary: {
    label: "Secundario",
    description: "Números de unidad y etiquetas pequeñas sobre los títulos.",
  },
  accent: {
    label: "Acento",
    description: "Detalles que resaltan: logo, viñetas y el botón «Ver contenido».",
  },
  background: {
    label: "Fondo",
    description: "Fondo de las páginas. Tarjetas y bordes se calculan a partir de él.",
  },
  text: {
    label: "Texto",
    description: "Títulos y párrafos. También es el fondo del pie de página.",
  },
};

export function roleLabel(role: ColorRole): string {
  return COLOR_ROLE_INFO[role].label.toLowerCase();
}
