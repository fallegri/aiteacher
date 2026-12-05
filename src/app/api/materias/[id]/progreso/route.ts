/**
 * GET /api/materias/[id]/progreso
 * Teacher/admin panel: groups, heatmap, patterns, reviewer audit summary.
 */
import { NextRequest, NextResponse } from "next/server";
import { requireAuth, hasRoleInInstitucion, forbidden } from "@/lib/session";
import { db } from "@/db/client";
import { materias, membresias } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import {
  getPanelMateria, getHeatmap, getPatrones, getResumenAuditoria,
} from "@/services/panel.service";

export async function GET(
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

  const [gruposPanel, heatmap, patrones, auditoria] = await Promise.all([
    getPanelMateria(materiaId),
    getHeatmap(materiaId),
    getPatrones(materiaId),
    getResumenAuditoria(materiaId),
  ]);

  return NextResponse.json({
    grupos: gruposPanel,
    heatmap,
    patrones,
    auditoria_revisor: auditoria,
  });
}
