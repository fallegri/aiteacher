/**
 * Institutional NVIDIA NIM configuration — admin only.
 * The API Key never leaves the server.
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, hasRoleInInstitucion, forbidden } from "@/lib/session";
import {
  getConfigIaInstitucional, upsertConfigIaInstitucional,
} from "@/services/configuracion-ia.service";

const upsertSchema = z.object({
  modelo: z.string().min(1).max(100),
  api_key: z.string().min(1).max(500),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const esAdmin = await hasRoleInInstitucion(auth.ctx.usuarioId, "admin", id);
  const esSuper = await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin");
  if (!esAdmin && !esSuper) return forbidden();

  const config = await getConfigIaInstitucional(id);
  return NextResponse.json({ configuracion: config });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: institucionId } = await params;

  const esAdmin = await hasRoleInInstitucion(auth.ctx.usuarioId, "admin", institucionId);
  const esSuper = await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin");
  if (!esAdmin && !esSuper) return forbidden();

  let body: unknown;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: { codigo: "INVALID_JSON", mensaje: "Cuerpo inválido" } }, { status: 400 }); }

  const parsed = upsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { codigo: "VALIDATION_ERROR", mensaje: "Se requieren modelo y api_key" } },
      { status: 422 }
    );
  }

  const result = await upsertConfigIaInstitucional(
    institucionId,
    auth.ctx.usuarioId,
    parsed.data
  );

  if (!result.ok) {
    return NextResponse.json(
      { error: { codigo: "VERIFICACION_FALLIDA", mensaje: "La clave NIM no pudo ser verificada contra NVIDIA." } },
      { status: 422 }
    );
  }

  return NextResponse.json({ ok: true, capacidades: result.capacidades });
}
