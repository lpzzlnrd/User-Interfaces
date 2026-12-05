import type { Page } from "@playwright/test";
import { SAMPLE_IMAGE, TEST_PREFIX } from "../support/env";
import { dismissToasts, enableEditMode, expect, expectToast, scrollToSection, test } from "../support/fixtures";
import { professorApi, readState, restoreState, type SiteState } from "../support/state";

type Unit = { id: number; number: number; title: string; isPublished: boolean; topics: { title: string }[] };
type GalleryImage = { id: number; title: string; position: number };

let initial: SiteState;

test.beforeAll(async () => {
  const api = await professorApi();
  initial = await readState(api);
  await api.dispose();
});

// Cada prueba deja la materia, la galería y el contenido como estaban.
test.afterEach(async () => {
  const api = await professorApi();
  await restoreState(api, initial);
  await api.dispose();
});

test.beforeEach(async ({ page, loginAs }) => {
  await loginAs("profesor");
  await page.goto("/profesor");
  await enableEditMode(page);
});

const getUnits = async (page: Page) => ((await (await page.request.get("/api/course")).json()) as { units: Unit[] }).units;
const getGallery = async (page: Page) => (await (await page.request.get("/api/gallery")).json()) as GalleryImage[];

async function studentText(page: Page, url = "/estudiante") {
  const context = await page.context().browser()!.newContext();
  const student = await context.newPage();
  await student.request.post("/api/auth/login", { data: { email: "estudiante@example.com", password: "estudiante123" } });
  await student.goto(new URL(url, page.url()).toString());
  const text = await student.locator("body").innerText();
  await context.close();
  return text;
}

test("el modo edición muestra una pestaña «Editar» en cada bloque", async ({ page }) => {
  for (const label of ["Editar banner", "Editar materia", "Editar contenido", "Editar galería", "Editar pie de página"]) {
    await expect(page.getByRole("button", { name: label, exact: true })).toHaveCount(1);
  }
  await page.getByRole("switch", { name: /Editar/ }).click();
  await expect(page.getByRole("button", { name: "Editar galería", exact: true })).toHaveCount(0);
});

test("editar los textos del banner y los datos de la materia", async ({ page }) => {
  await page.getByRole("button", { name: "Editar banner", exact: true }).click();
  const banner = page.getByRole("dialog", { name: "Editar banner" });
  const title = banner.getByLabel("Título", { exact: true });
  await title.fill("");
  await banner.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(banner.getByText("Escribe el título del banner.")).toBeVisible();

  const newTitle = `${TEST_PREFIX} Métodos Cuantitativos`;
  await title.fill(newTitle);
  // La página se actualiza en vivo antes de guardar.
  await expect(page.locator("#inicio-titulo")).toHaveText(newTitle);
  await banner.getByRole("button", { name: "Guardar cambios" }).click();
  await expectToast(page, "Banner actualizado");
  await expect(banner).toBeHidden();

  await dismissToasts(page);
  await scrollToSection(page, "materia");
  await page.getByRole("button", { name: "Editar materia", exact: true }).click();
  const course = page.getByRole("dialog", { name: "Datos de la materia" });
  const schedule = `${TEST_PREFIX} lunes y miércoles de 8:00 a 10:00`;
  await course.getByLabel("Horario").fill(schedule);
  await course.getByRole("button", { name: "Guardar cambios" }).click();
  await expectToast(page, "Datos de la materia guardados");
  await expect(page.locator("#materia")).toContainText(schedule);

  const seenByStudent = await studentText(page);
  expect(seenByStudent).toContain(newTitle);
  expect(seenByStudent).toContain(schedule);
});

test("galería: subir, editar, ordenar y eliminar una foto con confirmación", async ({ page }) => {
  await scrollToSection(page, "galeria");
  await page.getByRole("button", { name: "Agregar foto" }).click();
  const editor = page.getByRole("dialog", { name: "Editar galería" });
  await expect(editor).toBeVisible();

  await editor.getByRole("button", { name: "Subir foto" }).click();
  await expect(editor.getByText("Elige la foto que quieres subir.")).toBeVisible();

  const title = `${TEST_PREFIX} Foto de prueba`;
  await editor.locator("#gallery-upload-file").setInputFiles(SAMPLE_IMAGE);
  await editor.locator("#gallery-upload-title-input").fill(title);
  await editor.locator("#gallery-upload-caption").fill("Pie de la foto de prueba.");
  await editor.getByRole("button", { name: "Subir foto" }).click();
  await expectToast(page, "Foto agregada");

  let images = await getGallery(page);
  const added = images.find((image) => image.title === title)!;
  expect(images.at(-1)?.id, "la foto nueva queda al final").toBe(added.id);

  const edited = `${title} editada`;
  await editor.locator(`#gallery-${added.id}-title`).fill(edited);
  await editor.locator(`#gallery-card-${added.id}`).getByRole("button", { name: "Guardar" }).click();
  await expectToast(page, "Foto actualizada");

  await editor.getByRole("button", { name: `Subir «${edited}» una posición` }).click();
  await expectToast(page, "Orden guardado");
  images = await getGallery(page);
  expect(images.at(-2)?.id, "la foto subió un lugar").toBe(added.id);

  await page.keyboard.press("Escape");
  await expect(editor).toBeHidden();
  await expect(page.locator("#galeria")).toContainText(edited);
  expect(await studentText(page)).toContain(edited);

  // Eliminar pide confirmación y se puede conservar la foto.
  await dismissToasts(page);
  await scrollToSection(page, "galeria");
  await page.getByRole("button", { name: `Eliminar la foto «${edited}»` }).click();
  const confirm = page.getByRole("alertdialog");
  await expect(confirm).toContainText(`¿Eliminar la foto «${edited}»?`);
  await confirm.getByRole("button", { name: "Conservar" }).click();
  await expect(confirm).toBeHidden();
  expect((await getGallery(page)).some((image) => image.id === added.id)).toBe(true);

  await page.getByRole("button", { name: `Eliminar la foto «${edited}»` }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Eliminar foto" }).click();
  await expectToast(page, "Foto eliminada");
  expect((await getGallery(page)).some((image) => image.id === added.id)).toBe(false);
});

test("contenido: unidades y temas con confirmación al eliminar", async ({ page }) => {
  const before = await getUnits(page);
  const nextNumber = before.length + 1;
  const roman = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  const newRoman = roman[nextNumber - 1]!;
  const lastRoman = roman[before.length - 1]!;

  await scrollToSection(page, "contenido");
  await page.getByRole("button", { name: "Editar contenido", exact: true }).click();
  const editor = page.getByRole("dialog", { name: "Editar contenido" });

  // Crear una unidad (con validación) al final.
  await editor.getByRole("button", { name: "Agregar unidad" }).click();
  const unitDialog = page.getByRole("dialog", { name: "Nueva unidad" });
  await unitDialog.getByRole("button", { name: "Crear unidad" }).click();
  await expect(unitDialog.getByText("Escribe el título de la unidad.")).toBeVisible();
  const unitTitle = `${TEST_PREFIX} Unidad de prueba`;
  await unitDialog.getByLabel("Título", { exact: true }).fill(unitTitle);
  await unitDialog.getByLabel("Descripción").fill("Descripción de la unidad de prueba.");
  await unitDialog.getByRole("button", { name: "Crear unidad" }).click();
  await expectToast(page, `Unidad ${newRoman} creada`);
  let units = await getUnits(page);
  const created = units.find((unit) => unit.title === unitTitle)!;
  expect(created.number).toBe(nextNumber);

  // Temas: agregar, editar y eliminar.
  await dismissToasts(page);
  await editor.getByRole("button", { name: `Ver temas de la Unidad ${newRoman}` }).click();
  await editor.getByRole("button", { name: `Agrega el primer tema a la Unidad ${newRoman}` }).click();
  const topicDialog = page.getByRole("dialog", { name: `Nuevo tema ${nextNumber}.1` });
  await topicDialog.getByLabel("Título del tema").fill(`${TEST_PREFIX} Tema A`);
  await topicDialog.getByRole("button", { name: "Agregar tema" }).click();
  await expectToast(page, `Tema ${nextNumber}.1 agregado`);

  await editor.getByRole("button", { name: `Editar el tema ${nextNumber}.1` }).click();
  const editTopic = page.getByRole("dialog", { name: `Editar tema ${nextNumber}.1` });
  await editTopic.getByLabel("Título del tema").fill(`${TEST_PREFIX} Tema A editado`);
  await editTopic.getByRole("button", { name: "Guardar cambios" }).click();
  await expectToast(page, `Tema ${nextNumber}.1 guardado`);
  units = await getUnits(page);
  expect(units.find((unit) => unit.id === created.id)?.topics.map((topic) => topic.title)).toEqual([
    `${TEST_PREFIX} Tema A editado`,
  ]);

  // Publicar y ocultar una unidad.
  const hidden = before.find((unit) => !unit.isPublished);
  if (hidden) {
    const hiddenRoman = roman[hidden.number - 1]!;
    await editor.getByRole("switch", { name: `Unidad ${hiddenRoman} publicada` }).click();
    await expectToast(page, `Unidad ${hiddenRoman} publicada`);
    expect((await getUnits(page)).find((unit) => unit.id === hidden.id)?.isPublished).toBe(true);
    await editor.getByRole("switch", { name: `Unidad ${hiddenRoman} publicada` }).click();
    await expectToast(page, `Unidad ${hiddenRoman} oculta`);
  }

  // Subir la unidad nueva un lugar: la anterior última pasa a ser la siguiente.
  await dismissToasts(page);
  await editor.getByRole("button", { name: `Subir la Unidad ${newRoman}`, exact: true }).click();
  await expectToast(page, "Orden guardado");
  units = await getUnits(page);
  expect(units.find((unit) => unit.id === created.id)?.number).toBe(nextNumber - 1);

  // Eliminar un tema pide confirmación.
  await dismissToasts(page);
  await editor.getByRole("button", { name: `Eliminar el tema ${nextNumber - 1}.1` }).click();
  const topicConfirm = page.getByRole("alertdialog");
  await expect(topicConfirm).toContainText(`${TEST_PREFIX} Tema A editado`);
  await topicConfirm.getByRole("button", { name: "Eliminar tema" }).click();
  await expectToast(page, "Tema eliminado");

  // Eliminar la unidad (ya no es la última): la API renumera las siguientes.
  await dismissToasts(page);
  await editor.getByRole("button", { name: `Eliminar la Unidad ${lastRoman}`, exact: true }).click();
  const unitConfirm = page.getByRole("alertdialog");
  await expect(unitConfirm).toContainText(unitTitle);
  await expect(unitConfirm).toContainText("Las unidades siguientes cambian de número");
  await unitConfirm.getByRole("button", { name: "Eliminar unidad" }).click();
  await expectToast(page, "Unidad eliminada");

  units = await getUnits(page);
  expect(units.map((unit) => [unit.id, unit.number])).toEqual(before.map((unit) => [unit.id, unit.number]));
  await expect(editor.getByRole("heading", { name: unitTitle })).toHaveCount(0);
});
