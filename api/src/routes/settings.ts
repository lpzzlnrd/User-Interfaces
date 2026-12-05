import { and, eq, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { COURSE_ID, defaultColors, fonts, siteSettings, users } from "../db/schema.js";
import { toColors, toFont } from "../lib/serializers.js";
import { requireProfessor } from "../middleware/auth.js";

export const settingsRouter = Router();

const hexColor = (label: string) =>
  z
    .string({ error: `Ingresa el color ${label}` })
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, `El color ${label} debe tener el formato #RRGGBB`)
    .toUpperCase();

const colorsSchema = z.object({
  primary: hexColor("primario"),
  secondary: hexColor("secundario"),
  accent: hexColor("de acento"),
  background: hexColor("de fondo"),
  text: hexColor("del texto"),
});

// Colores, fuente activa de la materia y su autor en una sola consulta (la web la pide en cada render).
settingsRouter.get("/", async (_req, res) => {
  const [row] = await db
    .select({ settings: siteSettings, font: fonts, createdByName: users.name })
    .from(siteSettings)
    .leftJoin(fonts, and(eq(fonts.courseId, siteSettings.courseId), eq(fonts.isActive, true)))
    .leftJoin(users, eq(users.id, fonts.createdBy))
    .where(eq(siteSettings.courseId, COURSE_ID));

  res.json({
    colors: row ? toColors(row.settings) : { ...defaultColors },
    font: row?.font ? toFont({ ...row.font, createdByName: row.createdByName }) : null,
  });
});

settingsRouter.put("/colors", ...requireProfessor, async (req, res) => {
  const colors = colorsSchema.parse(req.body);
  const values = {
    colorPrimary: colors.primary,
    colorSecondary: colors.secondary,
    colorAccent: colors.accent,
    colorBackground: colors.background,
    colorText: colors.text,
  };
  const [row] = await db
    .insert(siteSettings)
    .values({ courseId: COURSE_ID, ...values })
    .onConflictDoUpdate({ target: siteSettings.courseId, set: { ...values, updatedAt: sql`now()` } })
    .returning();

  res.json({ colors: toColors(row) });
});
