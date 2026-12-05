import { NextRequest, NextResponse } from "next/server";

const SESSION_COOKIE = "at_session";

const PROTECTED_PREFIXES = [
  "/api/aprobaciones",
  "/api/instituciones",
  "/api/carreras",
  "/api/perfil",
  "/api/grupos",
  "/api/entregas",
  "/api/revisiones",
  "/api/materias",
  "/api/periodos",
  "/api/rubricas",
];

const PUBLIC_ROUTES = [
  "/api/auth/registro",
  "/api/auth/verificar-correo",
  "/api/auth/login",
];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isPublic = PUBLIC_ROUTES.some((r) => pathname.startsWith(r));
  if (isPublic) return NextResponse.next();

  const isProtected = PROTECTED_PREFIXES.some((r) => pathname.startsWith(r));
  if (!isProtected) return NextResponse.next();

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    return NextResponse.json(
      { error: { codigo: "UNAUTHENTICATED", mensaje: "No autenticado" } },
      { status: 401 }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
