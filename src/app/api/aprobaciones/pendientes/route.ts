import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db/client";
import { membresias, usuarios } from "@/db/schema";
import { validateSession } from "@/services/auth.service";
import { eq, and, inArray } from "drizzle-orm";

const SESSION_COOKIE = "at_session";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    return NextResponse.json(
      { error: { codigo: "UNAUTHENTICATED", mensaje: "No autenticado" } },
      { status: 401 }
    );
  }

  const { valid, usuarioId } = await validateSession(token);
  if (!valid || !usuarioId) {
    return NextResponse.json(
      { error: { codigo: "UNAUTHENTICATED", mensaje: "Sesión inválida" } },
      { status: 401 }
    );
  }

  const myMemberships = await db
    .select()
    .from(membresias)
    .where(and(eq(membresias.usuario_id, usuarioId), eq(membresias.estado, "activo")));

  const roles = myMemberships.map((m) => m.rol);
  const institutionIds = [
    ...new Set(myMemberships.map((m) => m.institucion_id).filter(Boolean)),
  ] as string[];
  const materiaIds = [
    ...new Set(myMemberships.map((m) => m.materia_id).filter(Boolean)),
  ] as string[];

  const rolesQueAprueban: Array<"admin" | "docente" | "estudiante"> = [];
  if (roles.includes("super_admin")) rolesQueAprueban.push("admin");
  if (roles.includes("admin")) rolesQueAprueban.push("docente");
  if (roles.includes("docente")) rolesQueAprueban.push("estudiante");

  if (rolesQueAprueban.length === 0) {
    return NextResponse.json({ pendientes: [] });
  }

  const pendientes = await db
    .select({
      id: membresias.id,
      usuario_id: membresias.usuario_id,
      nombre: usuarios.nombre,
      correo: usuarios.correo,
      rol: membresias.rol,
      institucion_id: membresias.institucion_id,
      materia_id: membresias.materia_id,
      creada_en: membresias.creada_en,
    })
    .from(membresias)
    .innerJoin(usuarios, eq(membresias.usuario_id, usuarios.id))
    .where(
      and(
        eq(membresias.estado, "pendiente_aprobacion"),
        inArray(membresias.rol, rolesQueAprueban as ("super_admin" | "admin" | "docente" | "estudiante")[])
      )
    );

  const filtered = pendientes.filter((p) => {
    if (p.rol === "admin") return roles.includes("super_admin");
    if (p.rol === "docente")
      return (
        roles.includes("admin") &&
        p.institucion_id !== null &&
        institutionIds.includes(p.institucion_id!)
      );
    if (p.rol === "estudiante")
      return (
        roles.includes("docente") &&
        p.materia_id !== null &&
        materiaIds.includes(p.materia_id!)
      );
    return false;
  });

  return NextResponse.json({ pendientes: filtered });
}
