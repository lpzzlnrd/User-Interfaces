import { and, asc, eq, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { COURSE_ID, topics, units } from "../db/schema.js";
import { HttpError, pgErrorCode } from "../lib/errors.js";
import { toTopic, toUnit } from "../lib/serializers.js";
import { assertSameIds, integer, orderSchema, parseId, partialUpdate, text } from "../lib/validation.js";
import { requireProfessor } from "../middleware/auth.js";
import { topicFields } from "./topics.js";

export const unitsRouter = Router();
unitsRouter.use(...requireProfessor);

const NOT_FOUND = "La unidad no existe";

const unitFields = {
  number: integer("El número de la unidad", 1, 99),
  title: text("El título de la unidad", 120),
  description: text("La descripción", 2000, { allowEmpty: true }),
  isPublished: z.boolean({ error: "Indica si la unidad está publicada (true o false)" }),
};
const createSchema = z.object({
  title: unitFields.title,
  description: unitFields.description.default(""),
  isPublished: unitFields.isPublished.default(true),
});
const updateSchema = partialUpdate(unitFields);
const createTopicSchema = z.object({
  title: topicFields.title,
  description: topicFields.description.optional(),
});

unitsRouter.post("/", async (req, res) => {
  const data = createSchema.parse(req.body);
  // Número y posición al final de la materia, calculados en el mismo INSERT.
  const [row] = await db
    .insert(units)
    .values({
      ...data,
      courseId: COURSE_ID,
      number: sql`(select coalesce(max(${units.number}), 0) + 1 from ${units} where ${units.courseId} = ${COURSE_ID})`,
      position: sql`(select coalesce(max(${units.position}), 0) + 1 from ${units} where ${units.courseId} = ${COURSE_ID})`,
    })
    .returning();
  res.status(201).json(toUnit({ ...row, topics: [] }));
});

// Ruta fija antes de /:id.
unitsRouter.put("/order", async (req, res) => {
  const { ids } = orderSchema.parse(req.body);
  await db.transaction(async (tx) => {
    const rows = await tx
      .select({ id: units.id })
      .from(units)
      .where(eq(units.courseId, COURSE_ID))
      .for("update");
    assertSameIds(
      rows.map((row) => row.id),
      ids,
      "La lista debe incluir todas las unidades, cada una una sola vez",
    );
    // Un solo UPDATE renumera number y position según el orden recibido.
    await tx.execute(sql`
      update ${units} set number = t.ord, position = t.ord
      from unnest(${sql.param(ids)}::int[]) with ordinality as t(id, ord)
      where ${units.id} = t.id`);
  });
  res.status(204).end();
});

unitsRouter.put("/:id", async (req, res) => {
  const id = parseId(req.params.id, NOT_FOUND);
  const data = updateSchema.parse(req.body);
  const [row] = await db.update(units).set(data).where(eq(units.id, id)).returning();
  if (!row) {
    throw new HttpError(404, NOT_FOUND);
  }
  const unitTopics = await db
    .select({ id: topics.id, title: topics.title, description: topics.description, position: topics.position })
    .from(topics)
    .where(eq(topics.unitId, id))
    .orderBy(asc(topics.position), asc(topics.id));
  res.json(toUnit({ ...row, topics: unitTopics }));
});

unitsRouter.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id, NOT_FOUND);
  await db.transaction(async (tx) => {
    // Bloquea las unidades de la materia, como al reordenar, para que dos
    // eliminaciones a la vez no se crucen al renumerar.
    await tx.select({ id: units.id }).from(units).where(eq(units.courseId, COURSE_ID)).for("update");
    // Los temas se borran en cascada (ON DELETE CASCADE).
    const [row] = await tx
      .delete(units)
      .where(and(eq(units.id, id), eq(units.courseId, COURSE_ID)))
      .returning({ id: units.id });
    if (!row) {
      throw new HttpError(404, NOT_FOUND);
    }
    // Las que quedan se renumeran en su orden actual, sin huecos (I, II, III…).
    await tx.execute(sql`
      update ${units} set number = t.ord, position = t.ord
      from (
        select id, row_number() over (order by position, id) as ord
        from ${units} where course_id = ${COURSE_ID}
      ) as t
      where ${units.id} = t.id and (${units.number} <> t.ord or ${units.position} <> t.ord)`);
  });
  res.status(204).end();
});

unitsRouter.post("/:id/topics", async (req, res) => {
  const unitId = parseId(req.params.id, NOT_FOUND);
  const data = createTopicSchema.parse(req.body);

  let row;
  try {
    [row] = await db
      .insert(topics)
      .values({
        ...data,
        unitId,
        position: sql`(select coalesce(max(${topics.position}), 0) + 1 from ${topics} where ${topics.unitId} = ${unitId})`,
      })
      .returning();
  } catch (error) {
    // Violación de clave foránea: la unidad no existe.
    if (pgErrorCode(error) === "23503") {
      throw new HttpError(404, NOT_FOUND);
    }
    throw error;
  }
  res.status(201).json(toTopic(row));
});
