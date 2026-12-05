/**
 * POST /api/entregas/[id]/revisiones
 * Enqueues a new review job for a web delivery.
 * Only group members can request a review.
 * Respects the daily rate limit (5/group/day).
 */
import { NextRequest, NextResponse } from "next/server";
import { requireAuth, forbidden } from "@/lib/session";
import { esMiembro } from "@/services/grupo.service";
import { getEntrega, conteoRevisionesDiarias } from "@/services/entrega.service";
import { db } from "@/db/client";
import { revisiones } from "@/db/schema";
import { ejecutarRevision } from "@/services/revision.service";

const MAX_REVISIONES_DIARIAS = 5;

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const { id: entregaId } = await params;

  const entrega = await getEntrega(entregaId);
  if (!entrega) {
    return NextResponse.json({ error: { codigo: "NOT_FOUND", mensaje: "Entrega no encontrada" } }, { status: 404 });
  }

  // Only members can request reviews
  const miembro = await esMiembro(auth.ctx.usuarioId, entrega.grupo_id);
  if (!miembro) return forbidden();

  // Check daily rate limit
  if (entrega.tipo === "formativa") {
    const conteo = await conteoRevisionesDiarias(entrega.grupo_id);
    if (conteo >= MAX_REVISIONES_DIARIAS) {
      return NextResponse.json(
        { error: { codigo: "LIMITE_DIARIO_ALCANZADO", mensaje: `Máximo ${MAX_REVISIONES_DIARIAS} revisiones formativas por día por grupo` } },
        { status: 429 }
      );
    }
  }

  // Create revision record in en_cola state
  const [revision] = await db
    .insert(revisiones)
    .values({ entrega_id: entregaId, estado: "en_cola" })
    .returning({ id: revisiones.id });

  // Run pipeline asynchronously (non-blocking)
  // In production this would be enqueued to a job queue (BullMQ/Redis).
  // For the MVP on Vercel we use waitUntil() or fire-and-forget with a Vercel Cron.
  // We start it here as a background promise, errors are caught inside ejecutarRevision.
  ejecutarRevision(revision.id).catch((err) => {
    console.error(`[revision:${revision.id}] pipeline error:`, err);
  });

  return NextResponse.json(
    { revision: { id: revision.id, estado: "en_cola" } },
    { status: 202 }
  );
}
