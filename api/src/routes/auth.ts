import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { userRoles, users } from "../db/schema.js";
import { clearSessionCookie, setSessionCookie } from "../lib/auth.js";
import { HttpError } from "../lib/errors.js";
import { toUser } from "../lib/serializers.js";
import { email, text } from "../lib/validation.js";
import { requireAuth } from "../middleware/auth.js";

export const authRouter = Router();

const BCRYPT_ROUNDS = 10;
// Se compara contra este hash cuando el correo no existe, para no revelar qué cuentas hay.
const dummyHash = bcrypt.hashSync("contrasena-de-relleno", BCRYPT_ROUNDS);

const registerSchema = z.object({
  name: text("El nombre", 80).min(2, "El nombre debe tener al menos 2 caracteres"),
  email: email(),
  password: z
    .string({ error: "Ingresa una contraseña" })
    .min(8, "La contraseña debe tener al menos 8 caracteres")
    .refine((password) => !bcrypt.truncates(password), "La contraseña es demasiado larga"),
  role: z.enum(userRoles, { error: "Elige un rol: profesor o estudiante" }),
});

const loginSchema = z.object({
  email: text("El correo", 160).toLowerCase(),
  password: z.string({ error: "Ingresa tu contraseña" }).min(1, "Ingresa tu contraseña"),
});

authRouter.post("/register", async (req, res) => {
  const data = registerSchema.parse(req.body);
  const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);
  const [user] = await db
    .insert(users)
    .values({ name: data.name, email: data.email, passwordHash, role: data.role })
    .onConflictDoNothing({ target: users.email })
    .returning();
  if (!user) {
    throw new HttpError(409, "Ya existe una cuenta con este correo", {
      email: "Ya existe una cuenta con este correo",
    });
  }
  await setSessionCookie(res, user);
  res.status(201).json({ user: toUser(user) });
});

authRouter.post("/login", async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  const valid = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);
  if (!user || !valid) {
    throw new HttpError(401, "Correo o contraseña incorrectos");
  }
  await setSessionCookie(res, user);
  res.json({ user: toUser(user) });
});

authRouter.post("/logout", (_req, res) => {
  clearSessionCookie(res);
  res.status(204).end();
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await db.query.users.findFirst({
    where: eq(users.id, req.user!.id),
    columns: { id: true, name: true, email: true, role: true },
  });
  if (!user) {
    clearSessionCookie(res);
    throw new HttpError(401, "Inicia sesión para continuar");
  }
  res.json({ user: toUser(user) });
});
