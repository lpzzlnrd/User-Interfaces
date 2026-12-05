import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "@/lib/session";
import type { CourseData, Font, GalleryImage, Settings } from "./types";

const API_URL = (process.env.API_URL ?? "http://localhost:4000").replace(/\/+$/, "");

/**
 * GET a la API desde el servidor: sin caché y reenviando la cookie de sesión.
 * Devuelve null si la API no responde o contesta con error, para que la
 * página muestre un estado de respaldo en lugar de romperse.
 */
export async function serverGet<T>(path: string, timeoutMs = 4000): Promise<T | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  try {
    const response = await fetch(`${API_URL}/api${path}`, {
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(token ? { Cookie: `${SESSION_COOKIE}=${token}` } : {}),
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

// cache() evita pedir lo mismo dos veces en una misma petición (layout y página).
export const getSettings = cache(() => serverGet<Settings>("/settings", 2500));
export const getCourse = cache(() => serverGet<CourseData>("/course"));
export const getGallery = cache(() => serverGet<GalleryImage[]>("/gallery"));
/** Tipografías registradas (solo profesor; la cookie viaja con la petición). */
export const getFonts = cache(() => serverGet<Font[]>("/fonts"));

/** Sesión actual a partir de la cookie (verificada con JWT_SECRET). */
export const getSession = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return verifySession(token);
});
