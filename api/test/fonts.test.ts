import type { Stream } from "node:stream";
import { eq } from "drizzle-orm";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { db } from "../src/db/index.js";
import { fonts, users } from "../src/db/schema.js";
import { pgErrorCode } from "../src/lib/errors.js";
import { fileExists, filesIn, loginAs, resetDatabase, sampleFont, variableFont, withSignature } from "./helpers.js";

let professor: Awaited<ReturnType<typeof loginAs>>;

beforeEach(async () => {
  await resetDatabase();
  professor = await loginAs("profesor");
});

const validColors = {
  primary: "#1f4e79",
  secondary: "#C2410C",
  accent: "#F0B429",
  background: "#F5F9FC",
  text: "#10243A",
};

// Lee la respuesta como Buffer para comparar el archivo servido.
function binary(res: Stream, done: (error: Error | null, body: Buffer) => void) {
  const chunks: Buffer[] = [];
  res.on("data", (chunk: Buffer) => chunks.push(chunk));
  res.on("end", () => done(null, Buffer.concat(chunks)));
}

function uploadFont(file: Buffer, filename: string, fields: Record<string, string | number> = {}) {
  const values = { name: "Merriweather", sizeTitle: 48, sizeSubtitle: 24, sizeParagraph: 18, ...fields };
  let req = professor.post("/api/fonts");
  for (const [key, value] of Object.entries(values)) {
    req = req.field(key, String(value));
  }
  return req.attach("file", file, filename);
}

describe("colores", () => {
  it("GET /api/settings es público y trae los colores y la fuente activa", async () => {
    const res = await request(app).get("/api/settings").expect(200);
    expect(res.body).toEqual({
      colors: { primary: "#4D5B23", secondary: "#A8482A", accent: "#D9A441", background: "#FAF6EE", text: "#2B2118" },
      font: {
        id: 1,
        name: "Lora",
        family: "fuente-1",
        url: expect.stringMatching(/^\/uploads\/fonts\/[0-9a-f-]{36}\.woff2$/),
        format: "woff2",
        weightRange: "100 900",
        sizeTitle: 56,
        sizeSubtitle: 22,
        sizeParagraph: 17,
        isActive: true,
        createdByName: "Profesor Demo",
        createdAt: expect.any(String),
      },
    });
  });

  it("PUT /api/settings/colors valida el formato #RRGGBB", async () => {
    const res = await professor
      .put("/api/settings/colors")
      .send({ ...validColors, primary: "#12345", text: undefined })
      .expect(400);
    expect(res.body.error.fields).toEqual({
      primary: "El color primario debe tener el formato #RRGGBB",
      text: "Ingresa el color del texto",
    });
  });

  it("PUT /api/settings/colors guarda la paleta y GET la refleja", async () => {
    const res = await professor.put("/api/settings/colors").send(validColors).expect(200);
    expect(res.body).toEqual({ colors: { ...validColors, primary: "#1F4E79" } });
    const settings = await request(app).get("/api/settings").expect(200);
    expect(settings.body.colors.primary).toBe("#1F4E79");
  });
});

describe("tipografías", () => {
  it("lista las fuentes por fecha de creación con quién las subió", async () => {
    const res = await professor.get("/api/fonts").expect(200);
    expect(
      res.body.map((font: { name: string; isActive: boolean; createdByName: string | null }) => [
        font.name,
        font.isActive,
        font.createdByName,
      ]),
    ).toEqual([
      ["Lora", true, "Profesor Demo"],
      ["Fraunces", false, "Profesor Demo"],
    ]);
  });

  it("guarda quién sube cada fuente y la conserva si se elimina esa cuenta", async () => {
    const other = request.agent(app);
    const account = await other
      .post("/api/auth/register")
      .send({ name: "Otra Profesora", email: "otra@example.com", password: "clave-segura", role: "profesor" })
      .expect(201);
    const upload = await other
      .post("/api/fonts")
      .field("name", "Subida por otra")
      .field("sizeTitle", "48")
      .field("sizeSubtitle", "24")
      .field("sizeParagraph", "18")
      .attach("file", await sampleFont(), "otra.woff2")
      .expect(201);
    expect(upload.body.createdByName).toBe("Otra Profesora");
    const [row] = await db.select({ createdBy: fonts.createdBy }).from(fonts).where(eq(fonts.id, upload.body.id));
    expect(row!.createdBy).toBe(account.body.user.id);

    // ON DELETE SET NULL: la fuente queda, sin autor.
    await db.delete(users).where(eq(users.id, account.body.user.id));
    const list = await professor.get("/api/fonts").expect(200);
    const font = list.body.find((item: { id: number }) => item.id === upload.body.id);
    expect(font.createdByName).toBeNull();
  });

  it("sube una fuente válida, la deja inactiva y la sirve en /uploads", async () => {
    const file = await sampleFont();
    const res = await uploadFont(file, "Merriweather-Regular.WOFF2").expect(201);
    expect(res.body).toEqual({
      id: 3,
      name: "Merriweather",
      family: "fuente-3",
      url: expect.stringMatching(/^\/uploads\/fonts\/[0-9a-f-]{36}\.woff2$/),
      format: "woff2",
      weightRange: "400",
      sizeTitle: 48,
      sizeSubtitle: 24,
      sizeParagraph: 18,
      isActive: false,
      createdByName: "Profesor Demo",
      createdAt: expect.any(String),
    });
    expect(fileExists(res.body.url)).toBe(true);

    const served = await request(app).get(res.body.url).buffer(true).parse(binary).expect(200);
    expect(served.headers["content-type"]).toBe("font/woff2");
    expect(Buffer.compare(served.body as Buffer, file)).toBe(0);
  });

  it("detecta el formato por la firma del archivo", async () => {
    const otf = await uploadFont(withSignature("OTTO"), "fuente.otf").expect(201);
    expect(otf.body.format).toBe("opentype");
    await professor.delete(`/api/fonts/${otf.body.id}`).expect(204);
    const ttf = await uploadFont(withSignature([0x00, 0x01, 0x00, 0x00]), "fuente.ttf").expect(201);
    expect(ttf.body.format).toBe("truetype");
  });

  it("rechaza extensiones y firmas inválidas", async () => {
    const cases: [Buffer, string][] = [
      [await sampleFont(), "fuente.exe"],
      [Buffer.from("esto no es una fuente"), "fuente.woff2"],
      [await sampleFont(), "fuente.ttf"],
      [withSignature("wOFF"), "fuente.woff2"],
    ];
    for (const [file, filename] of cases) {
      const res = await uploadFont(file, filename).expect(400);
      expect(res.body.error.fields.file, filename).toBe(
        "La tipografía debe ser un archivo .ttf, .otf, .woff o .woff2 válido",
      );
    }
    const missing = await professor.post("/api/fonts").send({ name: "Sin archivo", sizeTitle: 48, sizeSubtitle: 24, sizeParagraph: 18 }).expect(400);
    expect(missing.body.error.fields.file).toBe("Selecciona el archivo de la tipografía");
    expect(await filesIn("fonts")).toHaveLength(2);
  });

  it("rechaza archivos de más de 5 MB", async () => {
    const res = await uploadFont(withSignature("wOF2", 5 * 1024 * 1024 + 1), "grande.woff2").expect(400);
    expect(res.body.error.message).toBe("La tipografía no puede pesar más de 5 MB");
    expect(await filesIn("fonts")).toHaveLength(2);
  });

  it("valida el nombre y los tres tamaños", async () => {
    const res = await uploadFont(await sampleFont(), "fuente.woff2", {
      name: "  ",
      sizeTitle: 100,
      sizeSubtitle: 10,
      sizeParagraph: "grande",
    }).expect(400);
    expect(res.body.error.fields).toEqual({
      name: "Ingresa el nombre de la tipografía",
      sizeTitle: "El tamaño del título debe estar entre 24 y 96",
      sizeSubtitle: "El tamaño del subtítulo debe estar entre 14 y 48",
      sizeParagraph: "El tamaño del párrafo debe ser un número",
    });
  });

  it("un tamaño vacío o null pide el dato en vez de tomarlo como 0", async () => {
    const created = await uploadFont(await sampleFont(), "fuente.woff2", { sizeTitle: "", sizeSubtitle: "  " }).expect(400);
    expect(created.body.error.fields).toEqual({
      sizeTitle: "Ingresa el tamaño del título",
      sizeSubtitle: "Ingresa el tamaño del subtítulo",
    });

    const missing = await professor
      .post("/api/fonts")
      .field("name", "Sin tamaños")
      .attach("file", await sampleFont(), "fuente.woff2")
      .expect(400);
    expect(missing.body.error.fields).toEqual({
      sizeTitle: "Ingresa el tamaño del título",
      sizeSubtitle: "Ingresa el tamaño del subtítulo",
      sizeParagraph: "Ingresa el tamaño del párrafo",
    });

    const updated = await professor.patch("/api/fonts/2").send({ sizeTitle: null, sizeParagraph: "" }).expect(400);
    expect(updated.body.error.fields).toEqual({
      sizeTitle: "Ingresa el tamaño del título",
      sizeParagraph: "Ingresa el tamaño del párrafo",
    });
    // Los números enviados como texto se siguen aceptando.
    const text = await professor.patch("/api/fonts/2").send({ sizeTitle: " 60 " }).expect(200);
    expect(text.body.sizeTitle).toBe(60);
    expect(await filesIn("fonts")).toHaveLength(2);
  });

  it("guarda el rango de pesos real de una fuente variable .ttf u .otf", async () => {
    const ttf = await uploadFont(variableFont([0x00, 0x01, 0x00, 0x00], 100, 900), "variable.ttf").expect(201);
    expect(ttf.body).toMatchObject({ format: "truetype", weightRange: "100 900" });
    await professor.delete(`/api/fonts/${ttf.body.id}`).expect(204);

    const otf = await uploadFont(variableFont("OTTO", 300, 800), "variable.otf").expect(201);
    expect(otf.body).toMatchObject({ format: "opentype", weightRange: "300 800" });
    await professor.delete(`/api/fonts/${otf.body.id}`).expect(204);

    // Sin eje wght, con datos dañados o fuera de rango queda el peso normal.
    const cases: [Buffer, string][] = [
      [withSignature([0x00, 0x01, 0x00, 0x00]), "estatica.ttf"],
      [variableFont([0x00, 0x01, 0x00, 0x00], 100, 900, "wdth"), "ancho.ttf"],
      [variableFont([0x00, 0x01, 0x00, 0x00], 100, 900).subarray(0, 40), "cortada.ttf"],
      [variableFont([0x00, 0x01, 0x00, 0x00], 0, 1200), "fuera-de-rango.ttf"],
    ];
    for (const [file, filename] of cases) {
      const res = await uploadFont(file, filename).expect(201);
      expect(res.body.weightRange, filename).toBe("400");
      await professor.delete(`/api/fonts/${res.body.id}`).expect(204);
    }
  });

  it("permite como máximo 3 tipografías (409) sin dejar archivos huérfanos", async () => {
    await uploadFont(await sampleFont(), "tercera.woff2").expect(201);
    const res = await uploadFont(await sampleFont(), "cuarta.woff2").expect(409);
    expect(res.body.error.message).toBe("Ya hay 3 tipografías registradas. Elimina una para agregar otra");
    expect(await db.$count(fonts)).toBe(3);
    expect(await filesIn("fonts")).toHaveLength(3);
  });

  it("la primera tipografía registrada queda activa", async () => {
    await db.delete(fonts);
    const res = await uploadFont(await sampleFont(), "unica.woff2").expect(201);
    expect(res.body.isActive).toBe(true);
    const settings = await request(app).get("/api/settings").expect(200);
    expect(settings.body.font.id).toBe(res.body.id);
  });

  it("activar deja una sola fuente activa", async () => {
    const res = await professor.post("/api/fonts/2/activate").expect(200);
    expect(res.body).toMatchObject({ id: 2, name: "Fraunces", isActive: true });

    const active = await db.select({ id: fonts.id }).from(fonts).where(eq(fonts.isActive, true));
    expect(active).toEqual([{ id: 2 }]);
    const settings = await request(app).get("/api/settings").expect(200);
    expect(settings.body.font.name).toBe("Fraunces");

    // Activar la que ya está activa no cambia nada.
    await professor.post("/api/fonts/2/activate").expect(200);
    // Un id inexistente responde 404 y revierte la transacción.
    await professor.post("/api/fonts/999/activate").expect(404);
    const stillActive = await db.select({ id: fonts.id }).from(fonts).where(eq(fonts.isActive, true));
    expect(stillActive).toEqual([{ id: 2 }]);
  });

  it("la base impide dos fuentes activas en la misma materia (índice único parcial)", async () => {
    const error = await db
      .update(fonts)
      .set({ isActive: true })
      .where(eq(fonts.id, 2))
      .then(() => null, (reason: unknown) => reason);
    expect(pgErrorCode(error)).toBe("23505");
  });

  it("no borra la fuente activa y sí la inactiva junto con su archivo", async () => {
    const res = await professor.delete("/api/fonts/1").expect(409);
    expect(res.body.error.message).toBe("Activa otra tipografía antes de eliminar esta");

    const list = await professor.get("/api/fonts").expect(200);
    const fraunces = list.body.find((font: { id: number }) => font.id === 2);
    expect(fileExists(fraunces.url)).toBe(true);

    await professor.delete("/api/fonts/2").expect(204);
    expect(fileExists(fraunces.url)).toBe(false);
    expect(await db.$count(fonts)).toBe(1);
    await professor.delete("/api/fonts/2").expect(404);
  });

  it("PATCH actualiza el nombre y los tamaños", async () => {
    const res = await professor
      .patch("/api/fonts/2")
      .send({ name: "Fraunces Display", sizeTitle: 64 })
      .expect(200);
    expect(res.body).toMatchObject({ id: 2, name: "Fraunces Display", sizeTitle: 64, sizeSubtitle: 22 });

    const invalid = await professor.patch("/api/fonts/2").send({ sizeParagraph: 40 }).expect(400);
    expect(invalid.body.error.fields.sizeParagraph).toBe("El tamaño del párrafo debe estar entre 12 y 28");
    await professor.patch("/api/fonts/2").send({}).expect(400);
    await professor.patch("/api/fonts/999").send({ name: "X" }).expect(404);
  });
});
