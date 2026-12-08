import { eq } from "drizzle-orm";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app.js";
import { db, pool } from "../src/db/index.js";
import { course, fonts, galleryImages, siteSettings, topics, units, users } from "../src/db/schema.js";
import { fileExists, filesIn, loginAs, resetDatabase, sampleImage } from "./helpers.js";

let professor: Awaited<ReturnType<typeof loginAs>>;

beforeEach(async () => {
  await resetDatabase();
  professor = await loginAs("profesor");
});

const courseData = {
  name: "Métodos Cuantitativos II",
  code: "MC-2",
  description: "Programación lineal y teoría de decisiones.",
  professorName: "Ing. Argenis Rodríguez",
  professorEmail: "Profesor@Example.com",
  schedule: "Lunes y miércoles, 8:00 a 10:00",
  bannerTitle: "Métodos Cuantitativos",
  bannerSubtitle: "",
  bannerOverlay: 50,
};

type UnitBody = { id: number; number: number; position: number; title: string; isPublished: boolean; topics: unknown[] };

describe("materia", () => {
  it("GET /api/course devuelve la materia y las unidades con sus temas en orden", async () => {
    const res = await request(app).get("/api/course").expect(200);
    expect(res.body.course).toEqual({
      name: "Métodos Cuantitativos",
      code: "MCU08304 · 308C1",
      description: expect.stringContaining("Bienvenidos a la asignatura"),
      professorName: "Ing. Argenis Rodríguez",
      professorEmail: "rodarge32@gmail.com",
      schedule: "4 h semanales: 2 de teoría y 2 de laboratorio",
      bannerTitle: "Métodos Cuantitativos",
      bannerSubtitle: expect.any(String),
      bannerUrl: expect.stringMatching(/^http:\/\/media\.test\/banner\/[0-9a-f-]{36}\.webp$/),
      bannerOverlay: 35,
      updatedAt: expect.any(String),
    });

    const [first, ...rest] = res.body.units as UnitBody[];
    expect(first).toMatchObject({ number: 1, title: "Teoría de Líneas de espera", isPublished: true, position: 1 });
    expect(first!.topics).toEqual([
      { id: 1, title: expect.stringContaining("Conceptos básicos"), description: null, position: 1 },
      { id: 2, title: "Procesos de llegadas y de servicios.", description: null, position: 2 },
      { id: 3, title: "Tiempos entre llegadas y tiempos entre servicios.", description: null, position: 3 },
    ]);
    expect(rest.map((unit) => [unit.number, unit.title, unit.isPublished, unit.topics.length])).toEqual([
      [2, "Teoría de Inventarios", true, 4],
      [3, "Simulación", false, 4],
      [4, "Programación Entera", false, 4],
      [5, "Programación Dinámica", false, 4],
      [6, "Optimización de Modelos no Lineales", false, 5],
    ]);
  });

  it("GET /api/course trae materia, unidades y temas en una sola consulta (sin N+1)", async () => {
    const spy = vi.spyOn(pool, "query");
    try {
      await request(app).get("/api/course").expect(200);
      const statements = spy.mock.calls.map(([query]) =>
        typeof query === "string" ? query : (query as { text: string }).text,
      );
      expect(statements).toHaveLength(1);
      expect(statements[0]).toMatch(/from "course".*"units".*"topics"/s);
    } finally {
      spy.mockRestore();
    }
  });

  it("eliminar la materia borra en cascada su configuración y contenido", async () => {
    await db.delete(course);
    for (const table of [siteSettings, fonts, units, topics, galleryImages]) {
      expect(await db.$count(table)).toBe(0);
    }
    // Las cuentas no dependen de la materia.
    expect(await db.$count(users)).toBe(2);
  });

  it("PUT /api/course valida los datos", async () => {
    const res = await professor
      .put("/api/course")
      .send({ ...courseData, name: "", professorEmail: "correo", bannerOverlay: 90 })
      .expect(400);
    expect(res.body.error.fields).toEqual({
      name: "Ingresa el nombre de la materia",
      professorEmail: "Ingresa un correo válido",
      bannerOverlay: "El oscurecimiento del banner debe estar entre 0 y 80",
    });
  });

  it("PUT /api/course guarda los datos y mantiene el banner", async () => {
    const before = await request(app).get("/api/course");
    const res = await professor.put("/api/course").send(courseData).expect(200);
    expect(res.body.course).toEqual({
      ...courseData,
      professorEmail: "profesor@example.com",
      bannerUrl: before.body.course.bannerUrl,
      updatedAt: expect.any(String),
    });
    const after = await request(app).get("/api/course");
    expect(after.body.course.name).toBe("Métodos Cuantitativos II");
  });

  it("POST /api/course/banner reemplaza la imagen y borra la anterior", async () => {
    const before = await request(app).get("/api/course");
    const oldUrl: string = before.body.course.bannerUrl;
    expect(fileExists(oldUrl)).toBe(true);

    const res = await professor.post("/api/course/banner").attach("image", await sampleImage(), "portada.webp").expect(200);
    const newUrl: string = res.body.course.bannerUrl;
    expect(newUrl).toMatch(/^http:\/\/media\.test\/banner\/[0-9a-f-]{36}\.webp$/);
    expect(newUrl).not.toBe(oldUrl);
    expect(fileExists(newUrl)).toBe(true);
    expect(fileExists(oldUrl)).toBe(false);
    expect(await filesIn("banner")).toHaveLength(1);
  });

  it("POST /api/course/banner rechaza archivos que no son imágenes", async () => {
    const res = await professor
      .post("/api/course/banner")
      .attach("image", Buffer.from("texto plano"), "portada.jpg")
      .expect(400);
    expect(res.body.error.fields.image).toBe("La imagen debe ser un archivo JPG, PNG o WebP válido");
    expect(await filesIn("banner")).toHaveLength(1);
  });
});

describe("unidades", () => {
  it("crea una unidad al final con número y posición siguientes", async () => {
    const res = await professor
      .post("/api/units")
      .send({ title: "Programación lineal", description: "Modelos y método símplex" })
      .expect(201);
    expect(res.body).toEqual({
      id: 7,
      number: 7,
      title: "Programación lineal",
      description: "Modelos y método símplex",
      isPublished: true,
      position: 7,
      topics: [],
    });

    const draft = await professor.post("/api/units").send({ title: "Borrador", isPublished: false }).expect(201);
    expect(draft.body).toMatchObject({ number: 8, position: 8, description: "", isPublished: false });
  });

  it("edita una unidad y devuelve sus temas", async () => {
    const res = await professor
      .put("/api/units/3")
      .send({ title: "Programación lineal", isPublished: true })
      .expect(200);
    expect(res.body).toMatchObject({ id: 3, number: 3, title: "Programación lineal", isPublished: true });
    expect(res.body.topics).toHaveLength(4);

    const withTopics = await professor.put("/api/units/1").send({ number: 10 }).expect(200);
    expect(withTopics.body.number).toBe(10);
    expect(withTopics.body.topics).toHaveLength(3);
  });

  it("valida los datos de la unidad", async () => {
    const created = await professor.post("/api/units").send({ description: "Sin título" }).expect(400);
    expect(created.body.error.fields.title).toBe("Ingresa el título de la unidad");

    const empty = await professor.put("/api/units/1").send({}).expect(400);
    expect(empty.body.error.message).toBe("Envía al menos un dato para actualizar");

    const invalid = await professor.put("/api/units/1").send({ number: 0, isPublished: "sí" }).expect(400);
    expect(Object.keys(invalid.body.error.fields).sort()).toEqual(["isPublished", "number"]);

    // Un número vacío se pide, no se toma como 0.
    for (const number of [null, ""]) {
      const blank = await professor.put("/api/units/1").send({ number }).expect(400);
      expect(blank.body.error.fields.number, JSON.stringify(number)).toBe("Ingresa el número de la unidad");
    }

    await professor.put("/api/units/999").send({ title: "No existe" }).expect(404);
    await professor.put("/api/units/abc").send({ title: "No existe" }).expect(404);
  });

  it("elimina una unidad y sus temas en cascada", async () => {
    await professor.delete("/api/units/1").expect(204);
    expect(await db.$count(units)).toBe(5);
    expect(await db.$count(topics, eq(topics.unitId, 1))).toBe(0);
    expect(await db.$count(topics)).toBe(21);
    await professor.delete("/api/units/1").expect(404);
  });

  it("al eliminar una unidad renumera las restantes sin huecos", async () => {
    const order = async () =>
      ((await request(app).get("/api/course").expect(200)).body.units as UnitBody[]).map((unit) => [
        unit.id,
        unit.number,
        unit.position,
      ]);

    await professor.delete("/api/units/2").expect(204);
    expect(await order()).toEqual([
      [1, 1, 1],
      [3, 2, 2],
      [4, 3, 3],
      [5, 4, 4],
      [6, 5, 5],
    ]);

    // Respeta el orden actual (no el id) y una unidad nueva queda al final.
    await professor.put("/api/units/order").send({ ids: [6, 5, 4, 3, 1] }).expect(204);
    await professor.delete("/api/units/4").expect(204);
    expect(await order()).toEqual([
      [6, 1, 1],
      [5, 2, 2],
      [3, 3, 3],
      [1, 4, 4],
    ]);
    const created = await professor.post("/api/units").send({ title: "Nueva" }).expect(201);
    expect(created.body).toMatchObject({ number: 5, position: 5 });

    // Un id inexistente responde 404 y no cambia nada.
    await professor.delete("/api/units/4").expect(404);
    expect((await order()).map(([, number]) => number)).toEqual([1, 2, 3, 4, 5]);
  });

  it("reordena y renumera las unidades", async () => {
    await professor.put("/api/units/order").send({ ids: [6, 5, 4, 3, 2, 1] }).expect(204);
    const res = await request(app).get("/api/course").expect(200);
    expect((res.body.units as UnitBody[]).map((unit) => [unit.id, unit.number, unit.position])).toEqual([
      [6, 1, 1],
      [5, 2, 2],
      [4, 3, 3],
      [3, 4, 4],
      [2, 5, 5],
      [1, 6, 6],
    ]);
    // Los temas siguen con su unidad.
    expect((res.body.units as UnitBody[])[5]!.topics).toHaveLength(3);
  });

  it("rechaza un orden incompleto, repetido o con ids desconocidos", async () => {
    for (const ids of [[1, 2], [1, 1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 99], [], "1,2"]) {
      const res = await professor.put("/api/units/order").send({ ids }).expect(400);
      expect(res.body.error.fields.ids, JSON.stringify(ids)).toBeDefined();
    }
    const unchanged = await db.select({ id: units.id }).from(units).where(eq(units.position, 1));
    expect(unchanged).toEqual([{ id: 1 }]);
  });
});

describe("temas", () => {
  it("crea temas al final de su unidad", async () => {
    const res = await professor
      .post("/api/units/1/topics")
      .send({ title: "Modelo M/M/1", description: "Un servidor, llegadas de Poisson" })
      .expect(201);
    expect(res.body).toEqual({
      id: 25,
      title: "Modelo M/M/1",
      description: "Un servidor, llegadas de Poisson",
      position: 4,
    });

    const unit = await professor.post("/api/units").send({ title: "Borrador" }).expect(201);
    const first = await professor
      .post(`/api/units/${unit.body.id}/topics`)
      .send({ title: "Introducción", description: "" })
      .expect(201);
    expect(first.body).toMatchObject({ position: 1, description: null });

    const missing = await professor.post("/api/units/999/topics").send({ title: "Sin unidad" }).expect(404);
    expect(missing.body.error.message).toBe("La unidad no existe");
    await professor.post("/api/units/1/topics").send({ title: "" }).expect(400);
  });

  it("edita y elimina un tema", async () => {
    const res = await professor.put("/api/topics/2").send({ description: "Llegadas y servicios" }).expect(200);
    expect(res.body).toEqual({
      id: 2,
      title: "Procesos de llegadas y de servicios.",
      description: "Llegadas y servicios",
      position: 2,
    });

    const cleared = await professor.put("/api/topics/2").send({ description: null }).expect(200);
    expect(cleared.body.description).toBeNull();

    await professor.put("/api/topics/2").send({ title: "" }).expect(400);
    await professor.put("/api/topics/999").send({ title: "No existe" }).expect(404);

    await professor.delete("/api/topics/2").expect(204);
    await professor.delete("/api/topics/2").expect(404);
    const course = await request(app).get("/api/course");
    expect((course.body.units as UnitBody[])[0]!.topics).toHaveLength(2);
  });
});
