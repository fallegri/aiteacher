import { NextRequest, NextResponse } from "next/server";
import { requireAuth, forbidden } from "@/lib/session";
import { esJefe } from "@/services/grupo.service";
import { bloquearEntrega, getEntrega } from "@/services/entrega.service";
import { db } from "@/db/client";
import { membresias } from "@/db/schema";
import { eq, and } from "drizzle-orm";

/** POST /api/entregas/[id]/bloqueo — jefe de grupo */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: entregaId } = await params;

  const entrega = await getEntrega(entregaId);
  if (!entrega) return NextResponse.json({ error: { codigo: "NOT_FOUND", mensaje: "Entrega no encontrada" } }, { status: 404 });

  const jefe = await esJefe(auth.ctx.usuarioId, entrega.grupo_id);
  if (!jefe) return forbidden();

  const [mem] = await db
    .select({ id: membresias.id })
    .from(membresias)
    .where(and(eq(membresias.usuario_id, auth.ctx.usuarioId), eq(membresias.estado, "activo")))
    .limit(1);

  if (!mem) return forbidden();

  const result = await bloquearEntrega(entregaId, mem.id);
  if (!result.ok) {
    return NextResponse.json({ error: { codigo: result.error, mensaje: result.error } }, { status: 422 });
  }

  return NextResponse.json({ ok: true });
}
