import { asc, eq, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { COURSE_ID, galleryImages } from "../db/schema.js";
import { HttpError } from "../lib/errors.js";
import { toGalleryImage } from "../lib/serializers.js";
import { assertImageFile, imageUpload, removeUpload, saveUpload } from "../lib/uploads.js";
import { assertSameIds, orderSchema, parseId, partialUpdate, text } from "../lib/validation.js";
import { requireProfessor } from "../middleware/auth.js";

export const galleryRouter = Router();

const NOT_FOUND = "La imagen no existe";

const imageFields = {
  title: text("El título", 80),
  caption: text("El pie de foto", 240, { allowEmpty: true }),
};
const createSchema = z.object({ title: imageFields.title, caption: imageFields.caption.default("") });
const updateSchema = partialUpdate(imageFields);

galleryRouter.get("/", async (_req, res) => {
  const rows = await db
    .select()
    .from(galleryImages)
    .where(eq(galleryImages.courseId, COURSE_ID))
    .orderBy(asc(galleryImages.position), asc(galleryImages.id));
  res.json(rows.map(toGalleryImage));
});

galleryRouter.post("/", ...requireProfessor, imageUpload, async (req, res) => {
  const data = createSchema.parse(req.body);
  const image = assertImageFile(req.file);
  const imagePath = await saveUpload("gallery", image.extension, image.data);

  let row;
  try {
    [row] = await db
      .insert(galleryImages)
      .values({
        ...data,
        courseId: COURSE_ID,
        imagePath,
        position: sql`(select coalesce(max(${galleryImages.position}), 0) + 1 from ${galleryImages} where ${galleryImages.courseId} = ${COURSE_ID})`,
        createdBy: req.user!.id,
      })
      .returning();
  } catch (error) {
    await removeUpload(imagePath);
    throw error;
  }
  res.status(201).json(toGalleryImage(row));
});

// Ruta fija antes de /:id.
galleryRouter.put("/order", ...requireProfessor, async (req, res) => {
  const { ids } = orderSchema.parse(req.body);
  await db.transaction(async (tx) => {
    const rows = await tx
      .select({ id: galleryImages.id })
      .from(galleryImages)
      .where(eq(galleryImages.courseId, COURSE_ID))
      .for("update");
    assertSameIds(
      rows.map((row) => row.id),
      ids,
      "La lista debe incluir todas las imágenes de la galería, cada una una sola vez",
    );
    await tx.execute(sql`
      update ${galleryImages} set position = t.ord
      from unnest(${sql.param(ids)}::int[]) with ordinality as t(id, ord)
      where ${galleryImages.id} = t.id`);
  });
  res.status(204).end();
});

galleryRouter.put("/:id", ...requireProfessor, async (req, res) => {
  const id = parseId(req.params.id, NOT_FOUND);
  const data = updateSchema.parse(req.body);
  const [row] = await db.update(galleryImages).set(data).where(eq(galleryImages.id, id)).returning();
  if (!row) {
    throw new HttpError(404, NOT_FOUND);
  }
  res.json(toGalleryImage(row));
});

galleryRouter.delete("/:id", ...requireProfessor, async (req, res) => {
  const id = parseId(req.params.id, NOT_FOUND);
  const [row] = await db
    .delete(galleryImages)
    .where(eq(galleryImages.id, id))
    .returning({ imagePath: galleryImages.imagePath });
  if (!row) {
    throw new HttpError(404, NOT_FOUND);
  }
  await removeUpload(row.imagePath);
  res.status(204).end();
});
