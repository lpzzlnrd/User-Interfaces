import { eq } from "drizzle-orm";
import { Router } from "express";
import { db } from "../db/index.js";
import { topics } from "../db/schema.js";
import { HttpError } from "../lib/errors.js";
import { toTopic } from "../lib/serializers.js";
import { parseId, partialUpdate, text } from "../lib/validation.js";
import { requireProfessor } from "../middleware/auth.js";

export const topicsRouter = Router();
topicsRouter.use(...requireProfessor);

const NOT_FOUND = "El tema no existe";

export const topicFields = {
  title: text("El título del tema", 160),
  // Descripción opcional: un texto vacío se guarda como null.
  description: text("La descripción", 2000, { allowEmpty: true })
    .nullable()
    .transform((value) => value || null),
};
const updateSchema = partialUpdate(topicFields);

topicsRouter.put("/:id", async (req, res) => {
  const id = parseId(req.params.id, NOT_FOUND);
  const data = updateSchema.parse(req.body);
  const [row] = await db.update(topics).set(data).where(eq(topics.id, id)).returning();
  if (!row) {
    throw new HttpError(404, NOT_FOUND);
  }
  res.json(toTopic(row));
});

topicsRouter.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id, NOT_FOUND);
  const [row] = await db.delete(topics).where(eq(topics.id, id)).returning({ id: topics.id });
  if (!row) {
    throw new HttpError(404, NOT_FOUND);
  }
  res.status(204).end();
});
