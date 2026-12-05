/**
 * Shared session helpers — extract and validate session from a request.
 * Keeps route handlers thin.
 */
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db/client";
import { membresias } from "@/db/schema";
import { validateSession } from "@/services/auth.service";
import { eq, and } from "drizzle-orm";

export const SESSION_COOKIE = "at_session";

export type SessionContext = {
  usuarioId: string;
  sesionId: string;
};

export type AuthResult =
  | { ok: true; ctx: SessionContext }
  | { ok: false; response: NextResponse };

/** Validates the session cookie and returns the user id or a 401 response. */
export async function requireAuth(req: NextRequest): Promise<AuthResult> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: { codigo: "UNAUTHENTICATED", mensaje: "No autenticado" } },
        { status: 401 }
      ),
    };
  }

  const result = await validateSession(token);
  if (!result.valid || !result.usuarioId || !result.sesionId) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: { codigo: "UNAUTHENTICATED", mensaje: "Sesión inválida" } },
        { status: 401 }
      ),
    };
  }

  return {
    ok: true,
    ctx: { usuarioId: result.usuarioId, sesionId: result.sesionId },
  };
}

/** Returns the active roles of a user. */
export async function getUserRoles(usuarioId: string) {
  return db
    .select({
      rol: membresias.rol,
      institucion_id: membresias.institucion_id,
      materia_id: membresias.materia_id,
    })
    .from(membresias)
    .where(
      and(eq(membresias.usuario_id, usuarioId), eq(membresias.estado, "activo"))
    );
}

/** Checks if the user has a given role within an institution. */
export async function hasRoleInInstitucion(
  usuarioId: string,
  rol: "super_admin" | "admin" | "docente" | "estudiante",
  institucionId?: string
): Promise<boolean> {
  const roles = await getUserRoles(usuarioId);
  return roles.some(
    (r) =>
      r.rol === rol &&
      (rol === "super_admin" || r.institucion_id === institucionId)
  );
}

export function forbidden(): NextResponse {
  return NextResponse.json(
    { error: { codigo: "FORBIDDEN", mensaje: "Acceso denegado" } },
    { status: 403 }
  );
}

export function notFound(entidad = "Recurso"): NextResponse {
  return NextResponse.json(
    { error: { codigo: "NOT_FOUND", mensaje: `${entidad} no encontrado` } },
    { status: 404 }
  );
}
