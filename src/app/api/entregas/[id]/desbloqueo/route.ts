import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, hasRoleInInstitucion, forbidden } from "@/lib/session";
import { desbloquearEntrega, getEntrega } from "@/services/entrega.service";
import { getInstitucionDeGrupo } from "@/services/grupo.service";
import { db } from "@/db/client";
import { membresias } from "@/db/schema";
import { eq, and } from "drizzle-orm";

const schema = z.object({ motivo: z.string().min(1) });

/** POST /api/entregas/[id]/desbloqueo — docente o admin */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: entregaId } = await params;

  const entrega = await getEntrega(entregaId);
  if (!entrega) return NextResponse.json({ error: { codigo: "NOT_FOUND", mensaje: "Entrega no encontrada" } }, { status: 404 });

  const instId = await getInstitucionDeGrupo(entrega.grupo_id);
  if (!instId) return forbidden();

  const puede =
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin")) ||
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "admin", instId)) ||
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "docente", instId));

  if (!puede) return forbidden();

  let body: unknown;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: { codigo: "INVALID_JSON", mensaje: "Cuerpo inválido" } }, { status: 400 }); }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { codigo: "MOTIVO_REQUIRED", mensaje: "Se requiere motivo" } }, { status: 422 });
  }

  const [mem] = await db
    .select({ id: membresias.id })
    .from(membresias)
    .where(and(eq(membresias.usuario_id, auth.ctx.usuarioId), eq(membresias.estado, "activo")))
    .limit(1);

  if (!mem) return forbidden();

  const result = await desbloquearEntrega(entregaId, mem.id, parsed.data.motivo);
  if (!result.ok) {
    return NextResponse.json({ error: { codigo: result.error, mensaje: result.error } }, { status: 422 });
  }

  return NextResponse.json({ ok: true });
}
