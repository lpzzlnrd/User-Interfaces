import type { course, fonts, galleryImages, siteSettings, topics, units, users } from "../db/schema.js";
import { uploadUrl } from "./uploads.js";

// Forma pública (JSON) de cada entidad según el contrato de la API.

type UserRow = Pick<typeof users.$inferSelect, "id" | "name" | "email" | "role">;
type TopicRow = Pick<typeof topics.$inferSelect, "id" | "title" | "description" | "position">;
type UnitRow = typeof units.$inferSelect & { topics: TopicRow[] };

export const toUser = (user: UserRow) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
});

export const toColors = (settings: typeof siteSettings.$inferSelect) => ({
  primary: settings.colorPrimary,
  secondary: settings.colorSecondary,
  accent: settings.colorAccent,
  background: settings.colorBackground,
  text: settings.colorText,
});

export const toFont = (font: typeof fonts.$inferSelect & { createdByName: string | null }) => ({
  id: font.id,
  name: font.name,
  family: font.family,
  url: uploadUrl(font.filePath),
  format: font.format,
  weightRange: font.weightRange,
  sizeTitle: font.sizeTitle,
  sizeSubtitle: font.sizeSubtitle,
  sizeParagraph: font.sizeParagraph,
  isActive: font.isActive,
  createdByName: font.createdByName,
  createdAt: font.createdAt,
});

export const toCourse = (row: typeof course.$inferSelect) => ({
  name: row.name,
  code: row.code,
  description: row.description,
  professorName: row.professorName,
  professorEmail: row.professorEmail,
  schedule: row.schedule,
  bannerTitle: row.bannerTitle,
  bannerSubtitle: row.bannerSubtitle,
  bannerUrl: row.bannerImagePath ? uploadUrl(row.bannerImagePath) : null,
  bannerOverlay: row.bannerOverlay,
  updatedAt: row.updatedAt,
});

export const toTopic = (topic: TopicRow) => ({
  id: topic.id,
  title: topic.title,
  description: topic.description,
  position: topic.position,
});

export const toUnit = (unit: UnitRow) => ({
  id: unit.id,
  number: unit.number,
  title: unit.title,
  description: unit.description,
  isPublished: unit.isPublished,
  position: unit.position,
  topics: unit.topics.map(toTopic),
});

export const toGalleryImage = (image: typeof galleryImages.$inferSelect) => ({
  id: image.id,
  url: uploadUrl(image.imagePath),
  title: image.title,
  caption: image.caption,
  position: image.position,
});
