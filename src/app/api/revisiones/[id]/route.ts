/**
 * GET /api/revisiones/[id]
 * Returns the full revision result — only for group members and their teacher.
 */
import { NextRequest, NextResponse } from "next/server";
import { requireAuth, hasRoleInInstitucion, forbidden } from "@/lib/session";
import { esMiembro, getInstitucionDeGrupo } from "@/services/grupo.service";
import { db } from "@/db/client";
import { revisiones, entregas, hallazgos } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const { id: revisionId } = await params;

  const [revision] = await db
    .select()
    .from(revisiones)
    .where(eq(revisiones.id, revisionId))
    .limit(1);

  if (!revision) {
    return NextResponse.json({ error: { codigo: "NOT_FOUND", mensaje: "Revisión no encontrada" } }, { status: 404 });
  }

  const [entrega] = await db
    .select()
    .from(entregas)
    .where(eq(entregas.id, revision.entrega_id))
    .limit(1);

  if (!entrega) return forbidden();

  const instId = await getInstitucionDeGrupo(entrega.grupo_id);
  const esMiembroGrupo = await esMiembro(auth.ctx.usuarioId, entrega.grupo_id);
  const esDocenteInst = instId
    ? await hasRoleInInstitucion(auth.ctx.usuarioId, "docente", instId)
    : false;
  const esAdminInst = instId
    ? await hasRoleInInstitucion(auth.ctx.usuarioId, "admin", instId)
    : false;
  const esSuperAdmin = await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin");

  if (!esMiembroGrupo && !esDocenteInst && !esAdminInst && !esSuperAdmin) {
    return forbidden();
  }

  const hallazgosRevision = await db
    .select()
    .from(hallazgos)
    .where(eq(hallazgos.revision_id, revisionId));

  return NextResponse.json({ revision, hallazgos: hallazgosRevision });
}
