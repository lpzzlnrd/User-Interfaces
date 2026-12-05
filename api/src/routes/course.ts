import { asc, eq, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { COURSE_ID, course, topics, units } from "../db/schema.js";
import { HttpError } from "../lib/errors.js";
import { toCourse, toUnit } from "../lib/serializers.js";
import { assertImageFile, imageUpload, removeUpload, saveUpload } from "../lib/uploads.js";
import { email, integer, text } from "../lib/validation.js";
import { requireProfessor } from "../middleware/auth.js";

export const courseRouter = Router();

const NOT_CONFIGURED = "La materia todavía no está configurada";

const courseSchema = z.object({
  name: text("El nombre de la materia", 120),
  code: text("El código", 20, { allowEmpty: true }),
  description: text("La descripción", 4000),
  professorName: text("El nombre del profesor", 120),
  professorEmail: email("El correo del profesor"),
  schedule: text("El horario", 160, { allowEmpty: true }),
  bannerTitle: text("El título del banner", 120),
  bannerSubtitle: text("El subtítulo del banner", 240, { allowEmpty: true }),
  bannerOverlay: integer("El oscurecimiento del banner", 0, 80),
});

courseRouter.get("/", async (_req, res) => {
  // Materia, unidades y temas en una sola consulta relacional (JSON agregado), sin N+1.
  const row = await db.query.course.findFirst({
    where: eq(course.id, COURSE_ID),
    with: {
      units: {
        orderBy: [asc(units.position), asc(units.id)],
        with: {
          topics: {
            columns: { id: true, title: true, description: true, position: true },
            orderBy: [asc(topics.position), asc(topics.id)],
          },
        },
      },
    },
  });

  if (!row) {
    throw new HttpError(404, NOT_CONFIGURED);
  }
  const { units: unitRows, ...courseRow } = row;
  res.json({ course: toCourse(courseRow), units: unitRows.map(toUnit) });
});

courseRouter.put("/", ...requireProfessor, async (req, res) => {
  const data = courseSchema.parse(req.body);
  const [row] = await db
    .insert(course)
    .values({ id: COURSE_ID, ...data })
    .onConflictDoUpdate({ target: course.id, set: { ...data, updatedAt: sql`now()` } })
    .returning();
  res.json({ course: toCourse(row) });
});

courseRouter.post("/banner", ...requireProfessor, imageUpload, async (req, res) => {
  const image = assertImageFile(req.file);
  const imagePath = await saveUpload("banner", image.extension, image.data);

  let result;
  try {
    result = await db.transaction(async (tx) => {
      const [current] = await tx
        .select({ imagePath: course.bannerImagePath })
        .from(course)
        .where(eq(course.id, COURSE_ID))
        .for("update");
      if (!current) {
        throw new HttpError(404, NOT_CONFIGURED);
      }
      const [row] = await tx
        .update(course)
        .set({ bannerImagePath: imagePath, updatedAt: sql`now()` })
        .where(eq(course.id, COURSE_ID))
        .returning();
      return { row, previousPath: current.imagePath };
    });
  } catch (error) {
    await removeUpload(imagePath);
    throw error;
  }

  // El archivo anterior se borra recién cuando el cambio quedó guardado.
  await removeUpload(result.previousPath);
  res.json({ course: toCourse(result.row) });
});
