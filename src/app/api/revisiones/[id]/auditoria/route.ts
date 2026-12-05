/**
 * POST /api/revisiones/[id]/auditoria
 * Teacher registers agreement/disagreement with the LLM reviewer's output.
 * Feeds the weekly consistency indicator.
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, hasRoleInInstitucion, forbidden } from "@/lib/session";
import { db } from "@/db/client";
import { revisiones, entregas, auditoria_revisor } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getInstitucionDeGrupo } from "@/services/grupo.service";

const schema = z.object({
  acuerdo: z.boolean(),
  discrepancia_detalle: z.string().max(1000).optional(),
});

export async function POST(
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
    .select({ grupo_id: entregas.grupo_id })
    .from(entregas)
    .where(eq(entregas.id, revision.entrega_id))
    .limit(1);

  if (!entrega) return forbidden();

  const instId = await getInstitucionDeGrupo(entrega.grupo_id);
  const esDocente = instId
    ? await hasRoleInInstitucion(auth.ctx.usuarioId, "docente", instId)
    : false;
  const esAdmin = instId
    ? await hasRoleInInstitucion(auth.ctx.usuarioId, "admin", instId)
    : false;
  const esSuper = await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin");

  if (!esDocente && !esAdmin && !esSuper) return forbidden();

  let body: unknown;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: { codigo: "INVALID_JSON", mensaje: "Cuerpo inválido" } }, { status: 400 }); }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { codigo: "VALIDATION_ERROR", mensaje: "Se requiere acuerdo (boolean)" } },
      { status: 422 }
    );
  }

  await db.insert(auditoria_revisor).values({
    revision_id: revisionId,
    revisada_por: auth.ctx.usuarioId,
    acuerdo: parsed.data.acuerdo,
    discrepancia_detalle: parsed.data.discrepancia_detalle,
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}
