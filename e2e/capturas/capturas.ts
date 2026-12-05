import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Browser, Page } from "@playwright/test";
import { REPO_DIR } from "../support/env";
import { enableEditMode, expect, openAppearance, scrollToSection, test } from "../support/fixtures";

// Capturas del README en docs/capturas (npm run capturas). No guardan cambios.

const OUT_DIR = path.join(REPO_DIR, "docs", "capturas");
const MAX_BYTES = 300 * 1024;

test.use({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  await mkdir(OUT_DIR, { recursive: true });
});

/** Convierte la captura a WebP con el propio navegador y baja la calidad hasta pesar menos de 300 KB. */
async function toWebp(browser: Browser, png: Buffer) {
  const page = await browser.newPage();
  try {
    for (const quality of [0.82, 0.72, 0.6, 0.5]) {
      const dataUrl = await page.evaluate(
        async ({ source, q }) => {
          const image = new Image();
          image.src = source;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = image.naturalWidth;
          canvas.height = image.naturalHeight;
          canvas.getContext("2d")!.drawImage(image, 0, 0);
          return canvas.toDataURL("image/webp", q);
        },
        { source: `data:image/png;base64,${png.toString("base64")}`, q: quality },
      );
      const webp = Buffer.from(dataUrl.split(",")[1]!, "base64");
      if (webp.length <= MAX_BYTES) return webp;
    }
    throw new Error("La captura pesa más de 300 KB incluso con calidad baja");
  } finally {
    await page.close();
  }
}

async function capture(page: Page, name: string) {
  await page.mouse.move(1, 1);
  await page.waitForTimeout(600);
  const png = await page.screenshot();
  await writeFile(path.join(OUT_DIR, `${name}.webp`), await toWebp(page.context().browser()!, png));
}

test("página pública", async ({ page }) => {
  await page.goto("/");
  await capture(page, "publica");
});

test("inicio de sesión y registro", async ({ page }) => {
  await page.goto("/login");
  await capture(page, "login");
  await page.goto("/registro");
  await page.locator("label").filter({ hasText: "Administro la página" }).click();
  await capture(page, "registro");
});

test("vista del estudiante", async ({ page, loginAs }) => {
  await loginAs("estudiante");
  await page.goto("/estudiante");
  await scrollToSection(page, "contenido");
  await capture(page, "estudiante");
});

test("vista del profesor y modo edición", async ({ page, loginAs }) => {
  await loginAs("profesor");
  await page.goto("/profesor");
  await capture(page, "profesor");

  await enableEditMode(page);
  await page.locator("#materia").evaluate((element) => element.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(300);
  await page.locator("#materia").hover();
  await page.waitForTimeout(600);
  await page.screenshot().then(async (png) =>
    writeFile(path.join(OUT_DIR, "modo-edicion.webp"), await toWebp(page.context().browser()!, png)),
  );

  await scrollToSection(page, "contenido");
  await page.getByRole("button", { name: "Editar contenido", exact: true }).click();
  const editor = page.getByRole("dialog", { name: "Editar contenido" });
  await expect(editor).toBeVisible();
  await editor.getByRole("button", { name: "Ver temas de la Unidad I", exact: true }).click();
  await capture(page, "editor-contenido");
});

test("panel de Apariencia", async ({ page, loginAs }) => {
  await loginAs("profesor");
  await page.goto("/profesor");
  const panel = await openAppearance(page);
  const primary = panel.getByLabel("Primario", { exact: true });
  await primary.fill("#1F6F8B");
  await primary.press("Enter");
  const suggestions = panel.getByRole("heading", { name: "Paletas sugeridas" });
  await expect(suggestions).toBeVisible();
  // El panel ya se desplaza solo hasta las paletas sugeridas.
  await capture(page, "apariencia-colores");

  await panel.getByRole("button", { name: "Restablecer todo" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Restablecer colores" }).click();
  await panel.getByRole("tab", { name: /Tipografía/ }).click();
  await expect(panel.getByRole("table")).toBeVisible();
  await capture(page, "apariencia-tipografia");
});

test.describe("móvil", () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });

  test("página pública y galería en móvil", async ({ page }) => {
    await page.goto("/");
    await capture(page, "movil");
    // Título de la galería justo debajo del header flotante.
    await page
      .locator("#galeria-titulo")
      .evaluate((heading) => window.scrollTo(0, heading.getBoundingClientRect().top + window.scrollY - 130));
    await capture(page, "movil-galeria");
  });
});
