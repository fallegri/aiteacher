import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, hasRoleInInstitucion, forbidden } from "@/lib/session";
import {
  agregarMiembro, listarMiembros, getInstitucionDeGrupo,
} from "@/services/grupo.service";

const addSchema = z.object({ membresia_id: z.string().uuid() });

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: grupoId } = await params;

  const instId = await getInstitucionDeGrupo(grupoId);
  if (!instId) return NextResponse.json({ error: { codigo: "NOT_FOUND", mensaje: "Grupo no encontrado" } }, { status: 404 });

  const puedeVer =
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin")) ||
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "admin", instId)) ||
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "docente", instId));

  if (!puedeVer) return forbidden();

  const miembros = await listarMiembros(grupoId);
  return NextResponse.json({ miembros });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: grupoId } = await params;

  const instId = await getInstitucionDeGrupo(grupoId);
  if (!instId) return NextResponse.json({ error: { codigo: "NOT_FOUND", mensaje: "Grupo no encontrado" } }, { status: 404 });

  const puedeGestionar =
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin")) ||
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "admin", instId)) ||
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "docente", instId));

  if (!puedeGestionar) return forbidden();

  let body: unknown;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: { codigo: "INVALID_JSON", mensaje: "Cuerpo inválido" } }, { status: 400 }); }

  const parsed = addSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { codigo: "VALIDATION_ERROR", mensaje: "Datos inválidos", detalles: parsed.error.flatten() } },
      { status: 422 }
    );
  }

  const result = await agregarMiembro(grupoId, parsed.data.membresia_id);
  if (!result.ok) {
    const status = result.error === "GRUPO_LLENO" ? 422 : 409;
    return NextResponse.json({ error: { codigo: result.error, mensaje: result.error } }, { status });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
