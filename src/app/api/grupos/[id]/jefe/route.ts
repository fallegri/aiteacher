import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, hasRoleInInstitucion, forbidden } from "@/lib/session";
import { asignarJefe, getInstitucionDeGrupo } from "@/services/grupo.service";

const schema = z.object({ membresia_id: z.string().uuid() });

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: grupoId } = await params;

  const instId = await getInstitucionDeGrupo(grupoId);
  if (!instId) return NextResponse.json({ error: { codigo: "NOT_FOUND", mensaje: "Grupo no encontrado" } }, { status: 404 });

  const puedeAsignar =
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin")) ||
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "admin", instId)) ||
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "docente", instId));

  if (!puedeAsignar) return forbidden();

  let body: unknown;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: { codigo: "INVALID_JSON", mensaje: "Cuerpo inválido" } }, { status: 400 }); }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { codigo: "VALIDATION_ERROR", mensaje: "Se requiere membresia_id" } },
      { status: 422 }
    );
  }

  const result = await asignarJefe(grupoId, parsed.data.membresia_id, auth.ctx.usuarioId);
  if (!result.ok) {
    return NextResponse.json({ error: { codigo: result.error, mensaje: result.error } }, { status: 422 });
  }

  return NextResponse.json({ ok: true });
}
