import { NextResponse, type NextRequest } from "next/server";
import type { Role } from "@/lib/api/types";
import { homeForRole } from "@/lib/roles";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

function areaFor(pathname: string): Role | null {
  if (pathname === "/profesor" || pathname.startsWith("/profesor/")) return "profesor";
  if (pathname === "/estudiante" || pathname.startsWith("/estudiante/")) return "estudiante";
  return null;
}

// /profesor solo para profesores, /estudiante solo para estudiantes, y quien
// ya tiene sesión no vuelve a ver /login ni /registro.
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);
  const area = areaFor(pathname);

  if (area) {
    if (!session) {
      const login = new URL("/login", request.url);
      login.searchParams.set("next", pathname + search);
      const response = NextResponse.redirect(login);
      // Token vencido o inválido: se descarta.
      if (token) response.cookies.delete(SESSION_COOKIE);
      return response;
    }
    if (session.role !== area) {
      return NextResponse.redirect(new URL(homeForRole(session.role), request.url));
    }
    return NextResponse.next();
  }

  if (session) {
    return NextResponse.redirect(new URL(homeForRole(session.role), request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/profesor/:path*", "/estudiante/:path*", "/login", "/registro"],
};
