/**
 * GET /api/revisiones/[id]/estado
 * Lightweight polling endpoint — returns only the current state.
 * Front-end polls this every 5 seconds while the review is running.
 */
import { NextRequest, NextResponse } from "next/server";
import { requireAuth, forbidden } from "@/lib/session";
import { esMiembro } from "@/services/grupo.service";
import { db } from "@/db/client";
import { revisiones, entregas } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const { id: revisionId } = await params;

  const [revision] = await db
    .select({
      id: revisiones.id,
      estado: revisiones.estado,
      paso_actual: revisiones.paso_actual,
      error_codigo: revisiones.error_codigo,
      puntaje_total: revisiones.puntaje_total,
      aprobada: revisiones.aprobada,
    })
    .from(revisiones)
    .where(eq(revisiones.id, revisionId))
    .limit(1);

  if (!revision) {
    return NextResponse.json({ error: { codigo: "NOT_FOUND", mensaje: "Revisión no encontrada" } }, { status: 404 });
  }

  // Minimal auth: just check the user can see the entrega
  const [entrega] = await db
    .select({ grupo_id: entregas.grupo_id })
    .from(entregas)
    .where(eq(entregas.id,
      (await db.select({ entrega_id: revisiones.entrega_id }).from(revisiones).where(eq(revisiones.id, revisionId)).limit(1))[0]?.entrega_id ?? ""
    ))
    .limit(1);

  if (entrega) {
    const miembro = await esMiembro(auth.ctx.usuarioId, entrega.grupo_id);
    if (!miembro) return forbidden();
  }

  return NextResponse.json({ estado: revision });
}
