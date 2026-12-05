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

export const siteSettings = pgTable(
  "site_settings",
  {
    id: smallint("id").primaryKey().default(1),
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
    createdAt: createdAt(),
  },
  (t) => [
    // Una sola fuente activa a nivel de base.
    uniqueIndex("fonts_single_active_idx").on(t.isActive).where(sql`is_active`),
    index("fonts_created_at_idx").on(t.createdAt),
    check("fonts_format_check", sql`format IN ('woff2', 'woff', 'truetype', 'opentype')`),
    check("fonts_size_title_range", sql`size_title BETWEEN 24 AND 96`),
    check("fonts_size_subtitle_range", sql`size_subtitle BETWEEN 14 AND 48`),
    check("fonts_size_paragraph_range", sql`size_paragraph BETWEEN 12 AND 28`),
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

export const units = pgTable(
  "units",
  {
    id: serial("id").primaryKey(),
    number: smallint("number").notNull(),
    title: varchar("title", { length: 120 }).notNull(),
    description: text("description").notNull().default(""),
    isPublished: boolean("is_published").notNull().default(true),
    position: smallint("position").notNull(),
  },
  (t) => [index("units_position_idx").on(t.position)],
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
    imagePath: text("image_path").notNull(),
    title: varchar("title", { length: 80 }).notNull(),
    caption: varchar("caption", { length: 240 }).notNull().default(""),
    position: smallint("position").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("gallery_images_position_idx").on(t.position)],
);

export const unitsRelations = relations(units, ({ many }) => ({
  topics: many(topics),
}));

export const topicsRelations = relations(topics, ({ one }) => ({
  unit: one(units, { fields: [topics.unitId], references: [units.id] }),
}));
