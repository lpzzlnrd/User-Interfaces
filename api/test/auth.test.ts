import { decodeJwt } from "jose";
import request, { type Response } from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { db } from "../src/db/index.js";
import { fonts, galleryImages, units } from "../src/db/schema.js";
import { loginAs, resetDatabase } from "./helpers.js";

beforeEach(resetDatabase);

function sessionCookie(res: Response) {
  const cookies = [res.headers["set-cookie"] ?? []].flat();
  return cookies.find((cookie) => cookie.startsWith("token="));
}

describe("registro", () => {
  it("crea la cuenta, guarda el correo en minúsculas y abre sesión", async () => {
    const agent = request.agent(app);
    const res = await agent
      .post("/api/auth/register")
      .send({ name: "Ana Pérez", email: "  Ana.Perez@Example.com ", password: "clave-segura", role: "estudiante" })
      .expect(201);

    expect(res.body).toEqual({
      user: { id: expect.any(Number), name: "Ana Pérez", email: "ana.perez@example.com", role: "estudiante" },
    });

    const cookie = sessionCookie(res)!;
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(cookie).toMatch(/Path=\//);
    expect(cookie).toMatch(/Max-Age=604800/);
    expect(cookie).not.toMatch(/Secure/);
    expect(cookie).not.toMatch(/Domain/);

    const token = cookie.split(";")[0]!.slice("token=".length);
    expect(decodeJwt(token)).toMatchObject({
      sub: String(res.body.user.id),
      role: "estudiante",
      name: "Ana Pérez",
    });

    const me = await agent.get("/api/auth/me").expect(200);
    expect(me.body.user.email).toBe("ana.perez@example.com");
  });

  it("rechaza un correo ya registrado con 409", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Otro profesor", email: "PROFESOR@example.com", password: "12345678", role: "profesor" })
      .expect(409);
    expect(res.body.error.message).toBe("Ya existe una cuenta con este correo");
    expect(res.body.error.fields.email).toBeDefined();
  });

  it("valida los campos y devuelve un mensaje por campo", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "A", email: "no-es-correo", password: "corta", role: "admin" })
      .expect(400);
    expect(res.body.error.message).toBe("Revisa los datos ingresados");
    expect(Object.keys(res.body.error.fields).sort()).toEqual(["email", "name", "password", "role"]);
    expect(res.body.error.fields.password).toBe("La contraseña debe tener al menos 8 caracteres");
  });
});

describe("login, sesión y logout", () => {
  it("rechaza credenciales incorrectas con 401 y el mismo mensaje", async () => {
    for (const body of [
      { email: "profesor@example.com", password: "incorrecta" },
      { email: "nadie@example.com", password: "profesor123" },
    ]) {
      const res = await request(app).post("/api/auth/login").send(body).expect(401);
      expect(res.body).toEqual({ error: { message: "Correo o contraseña incorrectos" } });
    }
  });

  it("inicia sesión, devuelve el usuario en /me y cierra sesión", async () => {
    const agent = request.agent(app);
    const login = await agent
      .post("/api/auth/login")
      .send({ email: "Profesor@Example.com", password: "profesor123" })
      .expect(200);
    expect(login.body.user).toEqual({
      id: expect.any(Number),
      name: "Profesor Demo",
      email: "profesor@example.com",
      role: "profesor",
    });
    expect(login.body.user).not.toHaveProperty("passwordHash");

    const me = await agent.get("/api/auth/me").expect(200);
    expect(me.body.user).toEqual(login.body.user);

    const logout = await agent.post("/api/auth/logout").expect(204);
    expect(sessionCookie(logout)).toMatch(/Expires=Thu, 01 Jan 1970/);
    await agent.get("/api/auth/me").expect(401);
  });

  it("responde 401 en /me sin cookie o con un token inválido", async () => {
    const res = await request(app).get("/api/auth/me").expect(401);
    expect(res.body.error.message).toBe("Inicia sesión para continuar");

    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "profesor@example.com", password: "profesor123" });
    const token = sessionCookie(login)!.split(";")[0]!.slice("token=".length);
    const tampered = `${token.slice(0, -2)}xx`;
    await request(app).get("/api/auth/me").set("Cookie", `token=${tampered}`).expect(401);
    await request(app).get("/api/auth/me").set("Cookie", "token=no-es-un-jwt").expect(401);
  });
});

describe("roles", () => {
  const professorRoutes = [
    ["put", "/api/settings/colors"],
    ["get", "/api/fonts"],
    ["post", "/api/fonts"],
    ["patch", "/api/fonts/2"],
    ["post", "/api/fonts/2/activate"],
    ["delete", "/api/fonts/2"],
    ["put", "/api/course"],
    ["post", "/api/course/banner"],
    ["post", "/api/units"],
    ["put", "/api/units/order"],
    ["put", "/api/units/1"],
    ["delete", "/api/units/1"],
    ["post", "/api/units/1/topics"],
    ["put", "/api/topics/1"],
    ["delete", "/api/topics/1"],
    ["post", "/api/gallery"],
    ["put", "/api/gallery/order"],
    ["put", "/api/gallery/1"],
    ["delete", "/api/gallery/1"],
  ] as const;

  it("el estudiante recibe 403 en todas las rutas del profesor y no cambia nada", async () => {
    const student = await loginAs("estudiante");
    for (const [method, url] of professorRoutes) {
      const res = await student[method](url).send({ title: "Intento", ids: [1] });
      expect(res.status, `${method.toUpperCase()} ${url}`).toBe(403);
      expect(res.body.error.message).toBe("Esta acción solo está disponible para el profesor");
    }
    expect(await db.$count(fonts)).toBe(2);
    expect(await db.$count(units)).toBe(6);
    expect(await db.$count(galleryImages)).toBe(8);
  });

  it("sin sesión las rutas del profesor responden 401", async () => {
    for (const [method, url] of professorRoutes) {
      const res = await request(app)[method](url).send({});
      expect(res.status, `${method.toUpperCase()} ${url}`).toBe(401);
    }
  });

  it("las rutas públicas responden sin sesión", async () => {
    await request(app).get("/api/settings").expect(200);
    await request(app).get("/api/course").expect(200);
    await request(app).get("/api/gallery").expect(200);
  });
});
