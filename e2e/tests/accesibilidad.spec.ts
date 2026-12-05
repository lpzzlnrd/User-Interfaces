import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import type { Role } from "../support/env";
import { enableEditMode, expect, openAppearance, test } from "../support/fixtures";

// Revisión automática de accesibilidad (axe, WCAG 2.2 A y AA) y de desbordes
// horizontales en móvil, tableta y escritorio, para cada vista, panel y editor.

const WIDTHS = [375, 768, 1280] as const;

type View = {
  name: string;
  url: string;
  role?: Role;
  /** Abre el panel o diálogo a revisar. */
  open?: (page: Page) => Promise<void>;
  /** Solo en estos anchos. */
  widths?: readonly number[];
  /** Reglas de axe que no aplican a esta vista (con su motivo). */
  disableRules?: string[];
};

async function openEditor(page: Page, zoneLabel: string, dialogName: string) {
  await enableEditMode(page);
  await page.getByRole("button", { name: zoneLabel, exact: true }).click();
  await expect(page.getByRole("dialog", { name: dialogName })).toBeVisible();
}

const VIEWS: View[] = [
  { name: "página pública", url: "/" },
  {
    name: "visor de la galería",
    url: "/",
    open: async (page) => {
      await page.getByRole("button", { name: /^Ver en grande:/ }).first().click();
      await expect(page.getByRole("dialog")).toBeVisible();
    },
  },
  {
    name: "menú móvil",
    url: "/",
    widths: [375, 768],
    open: async (page) => {
      await page.getByRole("button", { name: "Abrir menú" }).click();
      await expect(page.getByRole("dialog", { name: "Menú de navegación" })).toBeVisible();
    },
  },
  { name: "inicio de sesión", url: "/login" },
  {
    name: "inicio de sesión con errores",
    url: "/login",
    open: async (page) => {
      await page.getByRole("button", { name: "Iniciar sesión" }).click();
      await expect(page.getByText("Escribe tu correo electrónico.")).toBeVisible();
    },
  },
  { name: "registro", url: "/registro" },
  { name: "vista del estudiante", url: "/estudiante", role: "estudiante" },
  {
    name: "menú de la cuenta",
    url: "/estudiante",
    role: "estudiante",
    widths: [768, 1280],
    // El menú emergente se muestra en un portal, fuera de los landmarks, como
    // indica el patrón de WAI-ARIA para menús; su botón sí está en el header.
    disableRules: ["region"],
    open: async (page) => {
      await page.getByRole("button", { name: /Menú de la cuenta/ }).click();
      await expect(page.getByRole("menu")).toBeVisible();
    },
  },
  {
    name: "menú móvil con sesión",
    url: "/estudiante",
    role: "estudiante",
    widths: [375],
    open: async (page) => {
      await page.getByRole("button", { name: "Abrir menú" }).click();
      const menu = page.getByRole("dialog", { name: "Menú de navegación" });
      await expect(menu.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();
    },
  },
  { name: "vista del profesor", url: "/profesor", role: "profesor" },
  { name: "modo edición", url: "/profesor", role: "profesor", open: enableEditMode },
  {
    name: "Apariencia: colores con paletas sugeridas",
    url: "/profesor",
    role: "profesor",
    open: async (page) => {
      const panel = await openAppearance(page);
      const primary = panel.getByLabel("Primario", { exact: true });
      await primary.fill("#1F6F8B");
      await primary.press("Enter");
      await expect(panel.getByRole("heading", { name: "Paletas sugeridas" })).toBeVisible();
    },
  },
  {
    name: "Apariencia: tipografía",
    url: "/profesor",
    role: "profesor",
    open: async (page) => {
      const panel = await openAppearance(page);
      await panel.getByRole("tab", { name: /Tipografía/ }).click();
      await expect(panel.getByRole("table")).toBeVisible();
    },
  },
  {
    name: "editor del banner",
    url: "/profesor",
    role: "profesor",
    open: (page) => openEditor(page, "Editar banner", "Editar banner"),
  },
  {
    name: "editor de la materia",
    url: "/profesor",
    role: "profesor",
    open: (page) => openEditor(page, "Editar materia", "Datos de la materia"),
  },
  {
    name: "editor de la galería",
    url: "/profesor",
    role: "profesor",
    open: (page) => openEditor(page, "Editar galería", "Editar galería"),
  },
  {
    name: "editor del contenido",
    url: "/profesor",
    role: "profesor",
    open: (page) => openEditor(page, "Editar contenido", "Editar contenido"),
  },
  {
    name: "diálogo de unidad nueva",
    url: "/profesor",
    role: "profesor",
    open: async (page) => {
      await openEditor(page, "Editar contenido", "Editar contenido");
      await page.getByRole("button", { name: "Agregar unidad" }).click();
      await expect(page.getByRole("dialog", { name: "Nueva unidad" })).toBeVisible();
    },
  },
  {
    name: "confirmación para eliminar",
    url: "/profesor",
    role: "profesor",
    open: async (page) => {
      await enableEditMode(page);
      await page.getByRole("button", { name: /^Eliminar la foto/ }).first().click();
      await expect(page.getByRole("alertdialog")).toBeVisible();
    },
  },
];

function describeViolations(violations: Awaited<ReturnType<AxeBuilder["analyze"]>>["violations"]) {
  return violations
    .map(
      (violation) =>
        `${violation.id} (${violation.impact}): ${violation.help}\n` +
        violation.nodes
          .slice(0, 5)
          .map((node) => `    ${node.target.join(" ")}`)
          .join("\n"),
    )
    .join("\n");
}

for (const width of WIDTHS) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: width < 768 ? 812 : 900 }, reducedMotion: "reduce" });

    for (const view of VIEWS) {
      if (view.widths && !view.widths.includes(width)) continue;

      test(view.name, async ({ page, loginAs }) => {
        if (view.role) await loginAs(view.role);
        await page.goto(view.url);
        await view.open?.(page);
        // Deja terminar las transiciones antes de medir contrastes.
        await page.waitForTimeout(500);

        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
          .exclude("nextjs-portal")
          .disableRules(view.disableRules ?? [])
          .analyze();
        expect(results.violations, describeViolations(results.violations)).toEqual([]);

        // Nada se sale de la pantalla por los costados.
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, "desborde horizontal en px").toBeLessThanOrEqual(0);
      });
    }
  });
}
