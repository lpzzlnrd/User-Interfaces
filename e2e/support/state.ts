import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { request, type APIRequestContext } from "@playwright/test";
import { BASE_URL, DEMO_ACCOUNTS, STATE_FILE } from "./env";

// Estado editable del sitio. Las pruebas lo guardan al empezar y lo restauran
// por la API al terminar, así los datos quedan como estaban.

type Colors = Record<"primary" | "secondary" | "accent" | "background" | "text", string>;
type Font = { id: number; name: string; sizeTitle: number; sizeSubtitle: number; sizeParagraph: number; isActive: boolean };
type Topic = { id: number; title: string; description: string | null };
type Unit = { id: number; number: number; title: string; description: string; isPublished: boolean; topics: Topic[] };
type Course = {
  name: string;
  code: string;
  description: string;
  professorName: string;
  professorEmail: string;
  schedule: string;
  bannerTitle: string;
  bannerSubtitle: string;
  bannerOverlay: number;
};
type GalleryImage = { id: number; title: string; caption: string; position: number };

export type SiteState = { colors: Colors; fonts: Font[]; course: Course | null; units: Unit[]; gallery: GalleryImage[] };

const COURSE_FIELDS = [
  "name",
  "code",
  "description",
  "professorName",
  "professorEmail",
  "schedule",
  "bannerTitle",
  "bannerSubtitle",
  "bannerOverlay",
] as const;

async function json<T>(api: APIRequestContext, url: string): Promise<T> {
  const res = await api.get(url);
  if (!res.ok()) throw new Error(`GET ${url} respondió ${res.status()}`);
  return (await res.json()) as T;
}

async function send(api: APIRequestContext, method: "put" | "patch" | "post" | "delete", url: string, data?: unknown) {
  const res = await api[method](url, data === undefined ? undefined : { data });
  if (!res.ok()) {
    throw new Error(`${method.toUpperCase()} ${url} respondió ${res.status()}: ${await res.text()}`);
  }
}

export async function professorApi(): Promise<APIRequestContext> {
  const api = await request.newContext({ baseURL: BASE_URL });
  const { email, password } = DEMO_ACCOUNTS.profesor;
  const res = await api.post("/api/auth/login", { data: { email, password } });
  if (!res.ok()) {
    throw new Error(`No se pudo iniciar sesión como profesor (${res.status()}). ¿Están las cuentas demo del seed?`);
  }
  return api;
}

export async function readState(api: APIRequestContext): Promise<SiteState> {
  const [{ colors }, fonts, courseData, gallery] = await Promise.all([
    json<{ colors: Colors }>(api, "/api/settings"),
    json<Font[]>(api, "/api/fonts"),
    json<{ course: Course | null; units: Unit[] }>(api, "/api/course"),
    json<GalleryImage[]>(api, "/api/gallery"),
  ]);
  return { colors, fonts, course: courseData.course, units: courseData.units, gallery };
}

export async function saveState(state: SiteState) {
  await mkdir(path.dirname(STATE_FILE), { recursive: true });
  await writeFile(STATE_FILE, JSON.stringify(state, null, 2));
}

export async function loadState(): Promise<SiteState> {
  return JSON.parse(await readFile(STATE_FILE, "utf8")) as SiteState;
}

const sameOrder = (a: number[], b: number[]) => a.length === b.length && a.every((id, i) => id === b[i]);

/** Deja colores, tipografías, materia, unidades, temas y galería como en `target`. */
export async function restoreState(api: APIRequestContext, target: SiteState) {
  const current = await readState(api);

  // Colores
  if (JSON.stringify(current.colors) !== JSON.stringify(target.colors)) {
    await send(api, "put", "/api/settings/colors", target.colors);
  }

  // Tipografías: primero la activa original, luego se borran las nuevas.
  const targetFontIds = new Set(target.fonts.map((font) => font.id));
  const targetActive = target.fonts.find((font) => font.isActive);
  if (targetActive && !current.fonts.some((font) => font.id === targetActive.id && font.isActive)) {
    await send(api, "post", `/api/fonts/${targetActive.id}/activate`);
  }
  for (const font of current.fonts) {
    if (!targetFontIds.has(font.id)) await send(api, "delete", `/api/fonts/${font.id}`);
  }
  for (const font of target.fonts) {
    const now = current.fonts.find((item) => item.id === font.id);
    if (
      now &&
      (now.name !== font.name ||
        now.sizeTitle !== font.sizeTitle ||
        now.sizeSubtitle !== font.sizeSubtitle ||
        now.sizeParagraph !== font.sizeParagraph)
    ) {
      const { name, sizeTitle, sizeSubtitle, sizeParagraph } = font;
      await send(api, "patch", `/api/fonts/${font.id}`, { name, sizeTitle, sizeSubtitle, sizeParagraph });
    }
  }

  // Datos de la materia y textos del banner
  if (target.course && current.course && COURSE_FIELDS.some((field) => current.course![field] !== target.course![field])) {
    await send(api, "put", "/api/course", Object.fromEntries(COURSE_FIELDS.map((field) => [field, target.course![field]])));
  }

  // Unidades y temas
  const targetUnitIds = new Set(target.units.map((unit) => unit.id));
  for (const unit of current.units) {
    if (!targetUnitIds.has(unit.id)) await send(api, "delete", `/api/units/${unit.id}`);
  }
  for (const unit of target.units) {
    const now = current.units.find((item) => item.id === unit.id);
    if (!now) continue;
    if (now.title !== unit.title || now.description !== unit.description || now.isPublished !== unit.isPublished) {
      await send(api, "put", `/api/units/${unit.id}`, {
        title: unit.title,
        description: unit.description,
        isPublished: unit.isPublished,
      });
    }
    const targetTopicIds = new Set(unit.topics.map((topic) => topic.id));
    for (const topic of now.topics) {
      if (!targetTopicIds.has(topic.id)) await send(api, "delete", `/api/topics/${topic.id}`);
    }
    for (const topic of unit.topics) {
      const topicNow = now.topics.find((item) => item.id === topic.id);
      if (topicNow && (topicNow.title !== topic.title || topicNow.description !== topic.description)) {
        await send(api, "put", `/api/topics/${topic.id}`, { title: topic.title, description: topic.description });
      }
    }
  }
  const afterUnits = (await json<{ units: Unit[] }>(api, "/api/course")).units;
  const unitOrder = target.units.map((unit) => unit.id).filter((id) => afterUnits.some((unit) => unit.id === id));
  if (unitOrder.length > 0 && !sameOrder(afterUnits.map((unit) => unit.id), unitOrder)) {
    await send(api, "put", "/api/units/order", { ids: unitOrder });
  }
  for (const unit of target.units) {
    const now = afterUnits.find((item) => item.id === unit.id);
    if (now && now.number !== unit.number) await send(api, "put", `/api/units/${unit.id}`, { number: unit.number });
  }

  // Galería
  const targetImageIds = new Set(target.gallery.map((image) => image.id));
  for (const image of current.gallery) {
    if (!targetImageIds.has(image.id)) await send(api, "delete", `/api/gallery/${image.id}`);
  }
  for (const image of target.gallery) {
    const now = current.gallery.find((item) => item.id === image.id);
    if (now && (now.title !== image.title || now.caption !== image.caption)) {
      await send(api, "put", `/api/gallery/${image.id}`, { title: image.title, caption: image.caption });
    }
  }
  const afterGallery = await json<GalleryImage[]>(api, "/api/gallery");
  const galleryOrder = target.gallery.map((image) => image.id).filter((id) => afterGallery.some((image) => image.id === id));
  // Reordenar también compacta las posiciones (1, 2, 3…) si quedaron huecos.
  const hasGaps = afterGallery.some((image, index) => image.position !== index + 1);
  if (galleryOrder.length > 0 && (hasGaps || !sameOrder(afterGallery.map((image) => image.id), galleryOrder))) {
    await send(api, "put", "/api/gallery/order", { ids: galleryOrder });
  }
}
