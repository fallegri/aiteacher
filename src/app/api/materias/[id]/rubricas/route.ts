/**
 * Rubric management — docente of the materia, admin, or super_admin.
 * GET: list versions or get published one.
 * POST: save new draft version.
 */
import { NextRequest, NextResponse } from "next/server";
import { requireAuth, hasRoleInInstitucion, forbidden } from "@/lib/session";
import { db } from "@/db/client";
import { materias, membresias } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import {
  guardarBorrador, listarVersiones, getRubricaPublicada,
} from "@/services/rubrica.service";
import { rubricaContenidoSchema } from "@/services/rubrica.service";
import type { RubricaContenido } from "@/services/rubrica.service";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: materiaId } = await params;

  // Find materia + institucion
  const [materia] = await db
    .select({ institucion_id: materias.institucion_id })
    .from(materias)
    .where(eq(materias.id, materiaId))
    .limit(1);

  if (!materia) {
    return NextResponse.json({ error: { codigo: "NOT_FOUND", mensaje: "Materia no encontrada" } }, { status: 404 });
  }

  // Docente assigned to this materia, admin, or super_admin
  const esDocenteMateria = await db
    .select({ id: membresias.id })
    .from(membresias)
    .where(
      and(
        eq(membresias.usuario_id, auth.ctx.usuarioId),
        eq(membresias.materia_id, materiaId),
        eq(membresias.rol, "docente"),
        eq(membresias.estado, "activo")
      )
    )
    .limit(1);

  const puede =
    esDocenteMateria.length > 0 ||
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin")) ||
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "admin", materia.institucion_id));

  if (!puede) return forbidden();

  // ?publicada=true → only the published version
  const { searchParams } = new URL(req.url);
  if (searchParams.get("publicada") === "true") {
    const publicada = await getRubricaPublicada(materiaId);
    return NextResponse.json({ rubrica: publicada });
  }

  const versiones = await listarVersiones(materiaId);
  return NextResponse.json({ versiones });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: materiaId } = await params;

  const [materia] = await db
    .select({ institucion_id: materias.institucion_id })
    .from(materias)
    .where(eq(materias.id, materiaId))
    .limit(1);

  if (!materia) {
    return NextResponse.json({ error: { codigo: "NOT_FOUND", mensaje: "Materia no encontrada" } }, { status: 404 });
  }

  const esDocenteMateria = await db
    .select({ id: membresias.id })
    .from(membresias)
    .where(
      and(
        eq(membresias.usuario_id, auth.ctx.usuarioId),
        eq(membresias.materia_id, materiaId),
        eq(membresias.rol, "docente"),
        eq(membresias.estado, "activo")
      )
    )
    .limit(1);

  const puede =
    esDocenteMateria.length > 0 ||
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin")) ||
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "admin", materia.institucion_id));

  if (!puede) return forbidden();

  let body: unknown;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: { codigo: "INVALID_JSON", mensaje: "Cuerpo inválido" } }, { status: 400 }); }

  const parsed = rubricaContenidoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { codigo: "VALIDATION_ERROR", mensaje: "Datos inválidos", detalles: parsed.error.flatten() } },
      { status: 422 }
    );
  }

  const result = await guardarBorrador(materiaId, parsed.data, auth.ctx.usuarioId);

  if (!result.ok) {
    return NextResponse.json(
      { error: { codigo: "PESOS_INVALIDOS", mensaje: result.error } },
      { status: 422 }
    );
  }

  return NextResponse.json({ version: result.version }, { status: 201 });
}
