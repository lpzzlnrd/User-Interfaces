import { eq } from "drizzle-orm";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { db } from "../src/db/index.js";
import { galleryImages, users } from "../src/db/schema.js";
import { fileExists, filesIn, loginAs, resetDatabase, sampleImage, withSignature } from "./helpers.js";

let professor: Awaited<ReturnType<typeof loginAs>>;

beforeEach(async () => {
  await resetDatabase();
  professor = await loginAs("profesor");
});

type ImageBody = { id: number; url: string; title: string; caption: string; position: number };

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG = [0xff, 0xd8, 0xff, 0xe0];

describe("galería", () => {
  it("GET /api/gallery es público y está ordenado por posición", async () => {
    const res = await request(app).get("/api/gallery").expect(200);
    expect(res.body).toHaveLength(9);
    expect(res.body[0]).toEqual({
      id: 1,
      url: expect.stringMatching(/^http:\/\/media\.test\/gallery\/[0-9a-f-]{36}\.webp$/),
      title: "Línea de espera",
      caption: "Los clientes llegan, esperan su turno en la cola y salen después de ser atendidos, como en la Unidad I.",
      position: 1,
    });
    expect((res.body as ImageBody[]).map((image) => image.position)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("sube imágenes válidas al final de la galería", async () => {
    const res = await professor
      .post("/api/gallery")
      .field("title", "Teoría de colas")
      .field("caption", "Clientes esperando en una fila")
      .attach("image", await sampleImage(), "Fila.WEBP")
      .expect(201);
    expect(res.body).toEqual({
      id: 10,
      url: expect.stringMatching(/^http:\/\/media\.test\/gallery\/[0-9a-f-]{36}\.webp$/),
      title: "Teoría de colas",
      caption: "Clientes esperando en una fila",
      position: 10,
    });
    expect(fileExists(res.body.url)).toBe(true);
    // La imagen queda a nombre de quien la subió (no se expone en la respuesta).
    const [row] = await db
      .select({ createdBy: galleryImages.createdBy, author: users.name })
      .from(galleryImages)
      .leftJoin(users, eq(users.id, galleryImages.createdBy))
      .where(eq(galleryImages.id, res.body.id));
    expect(row!.author).toBe("Profesor Demo");

    const png = await professor.post("/api/gallery").field("title", "PNG").attach("image", withSignature(PNG), "a.png").expect(201);
    expect(png.body).toMatchObject({ url: expect.stringMatching(/\.png$/), caption: "", position: 11 });
    const jpg = await professor.post("/api/gallery").field("title", "JPG").attach("image", withSignature(JPEG), "b.jpeg").expect(201);
    expect(jpg.body.url).toMatch(/\.jpg$/);

    const list = await request(app).get("/api/gallery");
    expect(list.body).toHaveLength(12);
  });

  it("rechaza archivos con extensión o firma inválida y datos incompletos", async () => {
    const cases: [Buffer, string][] = [
      [withSignature("GIF89a"), "animacion.gif"],
      [withSignature(JPEG), "imagen.png"],
      [Buffer.from("texto"), "imagen.jpg"],
      [withSignature("RIFF"), "imagen.webp"],
    ];
    for (const [file, filename] of cases) {
      const res = await professor.post("/api/gallery").field("title", "Prueba").attach("image", file, filename).expect(400);
      expect(res.body.error.fields.image, filename).toBe("La imagen debe ser un archivo JPG, PNG o WebP válido");
    }

    const noImage = await professor.post("/api/gallery").field("title", "Sin imagen").expect(400);
    expect(noImage.body.error.fields.image).toBe("Selecciona una imagen");

    const noTitle = await professor.post("/api/gallery").attach("image", await sampleImage(), "a.webp").expect(400);
    expect(noTitle.body.error.fields.title).toBe("Ingresa el título");

    const wrongField = await professor.post("/api/gallery").field("title", "X").attach("file", await sampleImage(), "a.webp").expect(400);
    expect(wrongField.body.error.message).toBe('Envía un solo archivo en el campo "image"');

    expect(await filesIn("gallery")).toHaveLength(9);
  });

  it("rechaza imágenes de más de 8 MB", async () => {
    const res = await professor
      .post("/api/gallery")
      .field("title", "Muy grande")
      .attach("image", withSignature(PNG, 8 * 1024 * 1024 + 1), "grande.png")
      .expect(400);
    expect(res.body.error.message).toBe("La imagen no puede pesar más de 8 MB");
    expect(await filesIn("gallery")).toHaveLength(9);
  });

  it("edita el título y el pie de foto", async () => {
    const res = await professor.put("/api/gallery/4").send({ caption: "Nuevo pie de foto" }).expect(200);
    expect(res.body).toMatchObject({ id: 4, title: "Calculadora y notas", caption: "Nuevo pie de foto" });

    const invalid = await professor.put("/api/gallery/4").send({ title: "x".repeat(81) }).expect(400);
    expect(invalid.body.error.fields.title).toBe("El título no puede superar los 80 caracteres");
    await professor.put("/api/gallery/4").send({}).expect(400);
    await professor.put("/api/gallery/999").send({ title: "No existe" }).expect(404);
  });

  it("reordena la galería", async () => {
    await professor.put("/api/gallery/order").send({ ids: [9, 8, 7, 6, 5, 4, 3, 2, 1] }).expect(204);
    const res = await request(app).get("/api/gallery");
    expect((res.body as ImageBody[]).map((image) => [image.id, image.position])).toEqual(
      [9, 8, 7, 6, 5, 4, 3, 2, 1].map((id, i) => [id, i + 1]),
    );
    await professor.put("/api/gallery/order").send({ ids: [1, 2, 3] }).expect(400);
  });

  it("elimina la imagen y su archivo", async () => {
    const list = await request(app).get("/api/gallery");
    const target = (list.body as ImageBody[])[0]!;
    expect(fileExists(target.url)).toBe(true);

    await professor.delete(`/api/gallery/${target.id}`).expect(204);
    expect(fileExists(target.url)).toBe(false);
    expect(await db.$count(galleryImages)).toBe(8);
    await professor.delete(`/api/gallery/${target.id}`).expect(404);
  });
});
