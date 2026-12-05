import { relations, sql } from "drizzle-orm";
import {
  boolean,
  char,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

export const userRoles = ["profesor", "estudiante"] as const;
export const fontFormats = ["woff2", "woff", "truetype", "opentype"] as const;

export type UserRole = (typeof userRoles)[number];
export type FontFormat = (typeof fontFormats)[number];

// Por ahora el sitio tiene una sola materia; las rutas trabajan con ella.
export const COURSE_ID = 1;

// Paleta "Natural cálida" de la plantilla.
export const defaultColors = {
  primary: "#4D5B23",
  secondary: "#A8482A",
  accent: "#D9A441",
  background: "#FAF6EE",
  text: "#2B2118",
} as const;

export const userRole = pgEnum("user_role", userRoles);

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();
const hexColor = (name: string, value: string) =>
  char(name, { length: 7 }).notNull().default(value);
const hexCheck = (column: string) =>
  check(`site_settings_${column}_hex`, sql.raw(`${column} ~ '^#[0-9A-Fa-f]{6}$'`));
// Materia a la que pertenece la fila; al borrar la materia se borra en cascada.
const courseId = () =>
  smallint("course_id")
    .notNull()
    .default(COURSE_ID)
    .references(() => course.id, { onDelete: "cascade" });
// Usuario que subió el archivo; si se elimina la cuenta, la fila queda sin autor.
const createdBy = () => integer("created_by").references(() => users.id, { onDelete: "set null" });

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 80 }).notNull(),
    email: varchar("email", { length: 160 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    role: userRole("role").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("users_email_key").on(t.email),
    check("users_email_lowercase", sql`email = lower(email)`),
  ],
);

export const course = pgTable(
  "course",
  {
    id: smallint("id").primaryKey().default(1),
    name: varchar("name", { length: 120 }).notNull(),
    code: varchar("code", { length: 20 }).notNull(),
    description: text("description").notNull(),
    professorName: varchar("professor_name", { length: 120 }).notNull(),
    professorEmail: varchar("professor_email", { length: 160 }).notNull(),
    schedule: varchar("schedule", { length: 160 }).notNull(),
    bannerTitle: varchar("banner_title", { length: 120 }).notNull(),
    bannerSubtitle: varchar("banner_subtitle", { length: 240 }).notNull(),
    bannerImagePath: text("banner_image_path"),
    bannerOverlay: smallint("banner_overlay").notNull().default(35),
    updatedAt: updatedAt(),
  },
  () => [
    check("course_single_row", sql`id = 1`),
    check("course_banner_overlay_range", sql`banner_overlay BETWEEN 0 AND 80`),
  ],
);

export const siteSettings = pgTable(
  "site_settings",
  {
    id: smallint("id").primaryKey().default(1),
    // Relación 1 a 1: una sola configuración por materia.
    courseId: courseId().unique("site_settings_course_id_key"),
    colorPrimary: hexColor("color_primary", defaultColors.primary),
    colorSecondary: hexColor("color_secondary", defaultColors.secondary),
    colorAccent: hexColor("color_accent", defaultColors.accent),
    colorBackground: hexColor("color_background", defaultColors.background),
    colorText: hexColor("color_text", defaultColors.text),
    updatedAt: updatedAt(),
  },
  () => [
    check("site_settings_single_row", sql`id = 1`),
    hexCheck("color_primary"),
    hexCheck("color_secondary"),
    hexCheck("color_accent"),
    hexCheck("color_background"),
    hexCheck("color_text"),
  ],
);

export const fonts = pgTable(
  "fonts",
  {
    id: serial("id").primaryKey(),
    courseId: courseId(),
    name: varchar("name", { length: 60 }).notNull(),
    // Nombre CSS interno derivado del id (fuente-1, fuente-2...).
    family: varchar("family", { length: 40 })
      .notNull()
      .unique("fonts_family_key")
      .generatedAlwaysAs(sql`'fuente-' || id::text`),
    filePath: text("file_path").notNull(),
    format: varchar("format", { length: 10, enum: fontFormats }).notNull(),
    weightRange: varchar("weight_range", { length: 16 }).notNull().default("400"),
    sizeTitle: smallint("size_title").notNull(),
    sizeSubtitle: smallint("size_subtitle").notNull(),
    sizeParagraph: smallint("size_paragraph").notNull(),
    isActive: boolean("is_active").notNull().default(false),
    createdBy: createdBy(),
    createdAt: createdAt(),
  },
  (t) => [
    // Una sola fuente activa por materia, a nivel de base.
    uniqueIndex("fonts_active_per_course_idx").on(t.courseId).where(sql`is_active`),
    index("fonts_course_id_created_at_idx").on(t.courseId, t.createdAt),
    index("fonts_created_by_idx").on(t.createdBy),
    check("fonts_format_check", sql`format IN ('woff2', 'woff', 'truetype', 'opentype')`),
    check("fonts_size_title_range", sql`size_title BETWEEN 24 AND 96`),
    check("fonts_size_subtitle_range", sql`size_subtitle BETWEEN 14 AND 48`),
    check("fonts_size_paragraph_range", sql`size_paragraph BETWEEN 12 AND 28`),
  ],
);

export const units = pgTable(
  "units",
  {
    id: serial("id").primaryKey(),
    courseId: courseId(),
    number: smallint("number").notNull(),
    title: varchar("title", { length: 120 }).notNull(),
    description: text("description").notNull().default(""),
    isPublished: boolean("is_published").notNull().default(true),
    position: smallint("position").notNull(),
  },
  (t) => [index("units_course_id_position_idx").on(t.courseId, t.position)],
);

export const topics = pgTable(
  "topics",
  {
    id: serial("id").primaryKey(),
    unitId: integer("unit_id")
      .notNull()
      .references(() => units.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 160 }).notNull(),
    description: text("description"),
    position: smallint("position").notNull(),
  },
  (t) => [index("topics_unit_id_position_idx").on(t.unitId, t.position)],
);

export const galleryImages = pgTable(
  "gallery_images",
  {
    id: serial("id").primaryKey(),
    courseId: courseId(),
    imagePath: text("image_path").notNull(),
    title: varchar("title", { length: 80 }).notNull(),
    caption: varchar("caption", { length: 240 }).notNull().default(""),
    position: smallint("position").notNull(),
    createdBy: createdBy(),
    createdAt: createdAt(),
  },
  (t) => [
    index("gallery_images_course_id_position_idx").on(t.courseId, t.position),
    index("gallery_images_created_by_idx").on(t.createdBy),
  ],
);

export const usersRelations = relations(users, ({ many }) => ({
  fonts: many(fonts),
  galleryImages: many(galleryImages),
}));

export const courseRelations = relations(course, ({ one, many }) => ({
  settings: one(siteSettings),
  fonts: many(fonts),
  units: many(units),
  galleryImages: many(galleryImages),
}));

export const siteSettingsRelations = relations(siteSettings, ({ one }) => ({
  course: one(course, { fields: [siteSettings.courseId], references: [course.id] }),
}));

export const fontsRelations = relations(fonts, ({ one }) => ({
  course: one(course, { fields: [fonts.courseId], references: [course.id] }),
  creator: one(users, { fields: [fonts.createdBy], references: [users.id] }),
}));

export const unitsRelations = relations(units, ({ one, many }) => ({
  course: one(course, { fields: [units.courseId], references: [course.id] }),
  topics: many(topics),
}));

export const topicsRelations = relations(topics, ({ one }) => ({
  unit: one(units, { fields: [topics.unitId], references: [units.id] }),
}));

export const galleryImagesRelations = relations(galleryImages, ({ one }) => ({
  course: one(course, { fields: [galleryImages.courseId], references: [course.id] }),
  creator: one(users, { fields: [galleryImages.createdBy], references: [users.id] }),
}));
