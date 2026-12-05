import { and, asc, count, eq, getTableColumns, ne, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { COURSE_ID, fonts, users } from "../db/schema.js";
import { HttpError } from "../lib/errors.js";
import { readWeightRange } from "../lib/font-weight.js";
import { toFont } from "../lib/serializers.js";
import { assertFontFile, fontUpload, removeUpload, saveUpload } from "../lib/uploads.js";
import { integer, parseId, partialUpdate, text } from "../lib/validation.js";
import { requireProfessor } from "../middleware/auth.js";

export const fontsRouter = Router();
fontsRouter.use(...requireProfessor);

const MAX_FONTS = 3;
const NOT_FOUND = "La tipografía no existe";

const fontFields = {
  name: text("El nombre de la tipografía", 60),
  sizeTitle: integer("El tamaño del título", 24, 96),
  sizeSubtitle: integer("El tamaño del subtítulo", 14, 48),
  sizeParagraph: integer("El tamaño del párrafo", 12, 28),
};
const createSchema = z.object(fontFields);
const updateSchema = partialUpdate(fontFields);

// Bloquea las escrituras concurrentes en fonts (las lecturas siguen) para que
// el máximo de 3 y la fuente activa se respeten aunque lleguen dos pedidos a la vez.
const lockFonts = sql`lock table ${fonts} in share row exclusive mode`;

// Columnas devueltas por las escrituras (RETURNING), con el nombre de quien subió la fuente.
const fontWithCreator = {
  ...getTableColumns(fonts),
  createdByName: sql<string | null>`(select ${users.name} from ${users} where ${users.id} = ${fonts.createdBy})`,
};

fontsRouter.get("/", async (_req, res) => {
  // Fuentes de la materia con su autor en una sola consulta (LEFT JOIN).
  const rows = await db
    .select({ ...getTableColumns(fonts), createdByName: users.name })
    .from(fonts)
    .leftJoin(users, eq(users.id, fonts.createdBy))
    .where(eq(fonts.courseId, COURSE_ID))
    .orderBy(asc(fonts.createdAt), asc(fonts.id));
  res.json(rows.map(toFont));
});

fontsRouter.post("/", fontUpload, async (req, res) => {
  const data = createSchema.parse(req.body);
  const file = assertFontFile(req.file);

  let filePath: string | undefined;
  let font;
  try {
    font = await db.transaction(async (tx) => {
      await tx.execute(lockFonts);
      const [{ total }] = await tx
        .select({ total: count() })
        .from(fonts)
        .where(eq(fonts.courseId, COURSE_ID));
      if (total >= MAX_FONTS) {
        throw new HttpError(409, "Ya hay 3 tipografías registradas. Elimina una para agregar otra");
      }
      filePath = await saveUpload("fonts", file.extension, file.data);
      // La primera tipografía registrada en la materia queda activa.
      const [row] = await tx
        .insert(fonts)
        .values({
          ...data,
          courseId: COURSE_ID,
          filePath,
          format: file.format,
          weightRange: readWeightRange(file.data, file.format),
          isActive: total === 0,
          createdBy: req.user!.id,
        })
        .returning(fontWithCreator);
      return row;
    });
  } catch (error) {
    await removeUpload(filePath);
    throw error;
  }
  res.status(201).json(toFont(font));
});

fontsRouter.patch("/:id", async (req, res) => {
  const id = parseId(req.params.id, NOT_FOUND);
  const data = updateSchema.parse(req.body);
  const [row] = await db.update(fonts).set(data).where(eq(fonts.id, id)).returning(fontWithCreator);
  if (!row) {
    throw new HttpError(404, NOT_FOUND);
  }
  res.json(toFont(row));
});

fontsRouter.post("/:id/activate", async (req, res) => {
  const id = parseId(req.params.id, NOT_FOUND);
  const font = await db.transaction(async (tx) => {
    await tx.execute(lockFonts);
    // Dos UPDATE en orden: primero se desactiva la actual de la materia para no
    // chocar con el índice único parcial y luego se activa la elegida.
    await tx
      .update(fonts)
      .set({ isActive: false })
      .where(and(eq(fonts.courseId, COURSE_ID), eq(fonts.isActive, true), ne(fonts.id, id)));
    const [row] = await tx
      .update(fonts)
      .set({ isActive: true })
      .where(and(eq(fonts.id, id), eq(fonts.courseId, COURSE_ID)))
      .returning(fontWithCreator);
    if (!row) {
      throw new HttpError(404, NOT_FOUND);
    }
    return row;
  });
  res.json(toFont(font));
});

fontsRouter.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id, NOT_FOUND);
  // La condición sobre is_active va en el mismo DELETE para que sea atómica.
  const [deleted] = await db
    .delete(fonts)
    .where(and(eq(fonts.id, id), eq(fonts.isActive, false)))
    .returning({ filePath: fonts.filePath });

  if (!deleted) {
    const exists = await db.$count(fonts, eq(fonts.id, id));
    throw exists
      ? new HttpError(409, "Activa otra tipografía antes de eliminar esta")
      : new HttpError(404, NOT_FOUND);
  }

  await removeUpload(deleted.filePath);
  res.status(204).end();
});
