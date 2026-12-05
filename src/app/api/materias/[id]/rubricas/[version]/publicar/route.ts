/**
 * POST /api/materias/[id]/rubricas/[version]/publicar
 * Publishes a draft version — becomes the active rubric.
 */
import { NextRequest, NextResponse } from "next/server";
import { requireAuth, hasRoleInInstitucion, forbidden } from "@/lib/session";
import { db } from "@/db/client";
import { materias, membresias } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { publicarRubrica } from "@/services/rubrica.service";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; version: string }> }
) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const { id: materiaId, version: versionStr } = await params;
  const version = parseInt(versionStr, 10);
  if (Number.isNaN(version)) {
    return NextResponse.json({ error: { codigo: "INVALID_VERSION", mensaje: "Versión inválida" } }, { status: 422 });
  }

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

  const result = await publicarRubrica(materiaId, version, auth.ctx.usuarioId);

  if (!result.ok) {
    return NextResponse.json(
      { error: { codigo: result.error === "BORRADOR_NO_ENCONTRADO" ? "NOT_FOUND" : "VALIDATION_ERROR", mensaje: result.error } },
      { status: result.error === "BORRADOR_NO_ENCONTRADO" ? 404 : 422 }
    );
  }

  return NextResponse.json({ ok: true });
}
