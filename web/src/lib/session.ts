// Verificación del JWT que emite la API (HS256, payload {sub, role, name}).
// Solo para el proxy y los Server Components: nunca importar desde el cliente.
import { jwtVerify } from "jose";
import type { Session } from "@/lib/roles";

export const SESSION_COOKIE = "token";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET ?? "dev-secret-metodos-cuantitativos",
);

export async function verifySession(token: string | undefined | null): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    const { sub, role, name } = payload;
    if (sub === undefined || typeof name !== "string") return null;
    if (role !== "profesor" && role !== "estudiante") return null;
    return { userId: String(sub), name, role };
  } catch {
    return null;
  }
}
