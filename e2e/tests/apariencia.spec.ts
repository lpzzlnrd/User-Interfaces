import path from "node:path";
import { EXAMPLE_FONTS_DIR, TEST_PREFIX } from "../support/env";
import { dismissToasts, expect, expectToast, openAppearance, test } from "../support/fixtures";
import { professorApi, readState, restoreState, type SiteState } from "../support/state";

const EXAMPLE_FONTS = [
  "merriweather-latin-400-normal.woff2",
  "playfair-display-latin-400-normal.woff2",
  "atkinson-hyperlegible-latin-400-normal.woff2",
];
const MAX_FONTS = 3;

let initial: SiteState;

test.beforeAll(async () => {
  const api = await professorApi();
  initial = await readState(api);
  await api.dispose();
});

// Cada prueba deja los colores y las tipografías como estaban.
test.afterEach(async () => {
  const api = await professorApi();
  await restoreState(api, initial);
  await api.dispose();
});

test.beforeEach(async ({ page, loginAs }) => {
  await loginAs("profesor");
  await page.goto("/profesor");
});

test.describe("Colores", () => {
  test("cambiar un color muestra paletas sugeridas y guardar confirma con un aviso", async ({ page }) => {
    const panel = await openAppearance(page);
    const suggestions = panel.getByRole("heading", { name: "Paletas sugeridas" });
    await expect(suggestions).toHaveCount(0);

    // Al cambiar un color aparece el menú de paletas, con vista previa en vivo.
    const primary = panel.getByLabel("Primario", { exact: true });
    await primary.fill("#1F6F8B");
    await primary.press("Enter");
    await expect(suggestions).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue("--theme-primary")))
      .toBe("#1F6F8B");
    const palettes = panel.locator('section[aria-labelledby="paletas-sugeridas"] li button');
    await expect(palettes).toHaveCount(8);
    for (const name of ["Análoga", "Complementaria", "Triádica", "Monocromática", "Natural cálida", "Océano", "Grafito", "Uva y mandarina"]) {
      await expect(panel.getByRole("button", { name: new RegExp(`^${name}`) })).toBeVisible();
    }

    // Aplicar una paleta sugerida cambia los cinco colores y avisa con un check.
    await panel.getByRole("button", { name: /^Océano/ }).click();
    await expectToast(page, "Paleta «Océano» aplicada");
    const applied = await primary.inputValue();
    expect(applied).not.toBe("#1F6F8B");

    await panel.getByRole("button", { name: "Guardar colores" }).click();
    await expectToast(page, /^Colores guardados/);

    // Tras recargar, el sitio usa la paleta guardada.
    await page.reload();
    await expect
      .poll(() => page.locator("#theme-variables").evaluate((style) => style.textContent))
      .toContain(`--theme-primary:${applied}`);
    const saved = await (await page.request.get("/api/settings")).json();
    expect(saved.colors.primary).toBe(applied);
  });

  test("un color inválido se marca y cerrar con cambios pide confirmación", async ({ page }) => {
    const panel = await openAppearance(page);
    const accent = panel.getByLabel("Acento", { exact: true });
    await accent.fill("#12XZ");
    await expect(panel.getByText(/Usa solo números del 0 al 9/)).toBeVisible();
    await accent.fill("#E11D48");
    await accent.press("Enter");

    await panel.getByRole("button", { name: "Cerrar el panel de apariencia" }).click();
    const confirm = page.getByRole("alertdialog", { name: "¿Cerrar sin guardar?" });
    await expect(confirm).toBeVisible();
    await confirm.getByRole("button", { name: "Descartar y cerrar" }).click();
    await expect(panel).toBeHidden();
    // La vista previa se descarta: no queda ningún color en línea.
    expect(await page.evaluate(() => document.documentElement.style.getPropertyValue("--theme-accent"))).toBe("");
  });
});

test.describe("Tipografía", () => {
  test("registrar hasta 3 tipografías, activar una y eliminarla", async ({ page }) => {
    const before = initial.fonts.length;
    expect(before, "la prueba necesita al menos un lugar libre (el seed deja 2 de 3)").toBeLessThan(MAX_FONTS);

    const panel = await openAppearance(page);
    await panel.getByRole("tab", { name: /Tipografía/ }).click();
    await expect(panel.getByRole("heading", { name: new RegExp(`Tipografías registradas \\(${before} de 3\\)`) })).toBeVisible();

    // El formulario usa un input file y tres input number.
    const file = panel.getByLabel("Archivo de la tipografía");
    await expect(file).toHaveAttribute("type", "file");
    for (const label of ["Título", "Subtítulo", "Párrafo"]) {
      await expect(panel.getByLabel(label, { exact: true })).toHaveAttribute("type", "number");
    }

    const created: string[] = [];
    for (const fileName of EXAMPLE_FONTS.slice(0, MAX_FONTS - before)) {
      await file.setInputFiles(path.join(EXAMPLE_FONTS_DIR, fileName));
      await expect(panel.getByText(/^Vista previa de «/)).toBeVisible();
      const name = `${TEST_PREFIX} ${await panel.getByLabel("Nombre", { exact: true }).inputValue()}`;
      await panel.getByLabel("Nombre", { exact: true }).fill(name);
      await panel.getByLabel("Título", { exact: true }).fill("48");
      await panel.getByLabel("Subtítulo", { exact: true }).fill("24");
      await panel.getByLabel("Párrafo", { exact: true }).fill("18");
      await panel.getByRole("button", { name: "Registrar tipografía" }).click();
      await expectToast(page, `Tipografía «${name}» registrada`);
      created.push(name);
      await dismissToasts(page);
    }

    // Con 3 registradas el formulario se deshabilita y lo explica.
    await expect(panel.getByRole("heading", { name: /Tipografías registradas \(3 de 3\)/ })).toBeVisible();
    await expect(panel.getByText("Ya hay 3 tipografías registradas")).toBeVisible();
    await expect(file).toBeDisabled();
    const fourth = await page.request.post("/api/fonts", {
      multipart: {
        name: "Cuarta",
        sizeTitle: "56",
        sizeSubtitle: "22",
        sizeParagraph: "17",
        file: { name: "cuarta.woff2", mimeType: "font/woff2", buffer: Buffer.from("wOF2-prueba") },
      },
    });
    expect(fourth.status()).toBe(409);

    // Cada nombre de la tabla se escribe con su propia fuente.
    const fonts = (await (await page.request.get("/api/fonts")).json()) as { name: string; family: string }[];
    for (const font of fonts) {
      const cell = panel.locator("td span", { hasText: new RegExp(`^${font.name}$`) }).first();
      await expect(cell).toHaveCSS("font-family", new RegExp(`^"?${font.family}"?,`));
    }

    // Solo una activa: el radio de la nueva reemplaza al de la anterior.
    const name = created[0]!;
    const previous = initial.fonts.find((font) => font.isActive);
    await panel.getByRole("radio", { name: `Usar ${name} en el sitio` }).check();
    await expectToast(page, `Ahora el sitio usa ${name}`);
    await expect(panel.getByRole("radio", { name: `Usar ${name} en el sitio` })).toBeChecked();
    await expect(panel.getByRole("radio", { checked: true })).toHaveCount(1);
    const family = fonts.find((font) => font.name === name)!.family;
    await expect(page.locator("h1").first()).toHaveCSS("font-family", new RegExp(`^"?${family}"?,`));

    // La activa no se puede eliminar; se vuelve a la anterior y se elimina la nueva.
    await expect(panel.getByRole("button", { name: new RegExp(`^Eliminar ${name}`) })).toHaveAttribute("aria-disabled", "true");
    if (previous) {
      await panel.getByRole("radio", { name: `Usar ${previous.name} en el sitio` }).check();
      await expectToast(page, `Ahora el sitio usa ${previous.name}`);
    }
    await dismissToasts(page);
    await panel.getByRole("button", { name: `Eliminar ${name}`, exact: true }).click();
    const confirm = page.getByRole("alertdialog", { name: `¿Eliminar «${name}»?` });
    await expect(confirm).toBeVisible();
    await confirm.getByRole("button", { name: "Eliminar", exact: true }).click();
    await expectToast(page, `Tipografía «${name}» eliminada`);
    await expect(panel.getByRole("heading", { name: /Tipografías registradas \(2 de 3\)/ })).toBeVisible();
    await expect(file).toBeEnabled();
  });

  test("editar los tamaños de una tipografía confirma con un aviso", async ({ page }) => {
    const target = initial.fonts[0]!;
    const panel = await openAppearance(page);
    await panel.getByRole("tab", { name: /Tipografía/ }).click();
    await panel.getByRole("button", { name: `Editar ${target.name}` }).click();
    const dialog = page.getByRole("dialog", { name: "Editar tipografía" });
    await dialog.getByLabel("Título", { exact: true }).fill("64");
    await dialog.getByRole("button", { name: "Guardar cambios" }).click();
    await expectToast(page, "Cambios guardados");
    await expect(panel.getByRole("cell", { name: /Título 64 px/ })).toBeVisible();
  });
});
