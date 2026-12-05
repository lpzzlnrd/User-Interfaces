import type { CookieOptions, Response } from "express";
import { SignJWT, jwtVerify } from "jose";
import { z } from "zod";
import { env } from "../config/env.js";
import { type UserRole, userRoles } from "../db/schema.js";

export type SessionUser = { id: number; role: UserRole; name: string };

export const SESSION_COOKIE = "token";
const SESSION_DAYS = 7;

const secret = new TextEncoder().encode(env.JWT_SECRET);

// Acuerdo con la web: HttpOnly, SameSite=Lax, Path=/, sin Domain y Secure solo con COOKIE_SECURE.
const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  path: "/",
  secure: env.COOKIE_SECURE,
};

const payloadSchema = z.object({
  sub: z.string().regex(/^[1-9]\d*$/),
  role: z.enum(userRoles),
  name: z.string(),
});

export function signSessionToken(user: SessionUser) {
  return new SignJWT({ role: user.role, name: user.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user.id))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret);
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    const data = payloadSchema.parse(payload);
    return { id: Number(data.sub), role: data.role, name: data.name };
  } catch {
    return null;
  }
}

export async function setSessionCookie(res: Response, user: SessionUser) {
  const token = await signSessionToken(user);
  res.cookie(SESSION_COOKIE, token, {
    ...cookieOptions,
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}
