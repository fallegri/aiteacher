import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, hasRoleInInstitucion, forbidden } from "@/lib/session";
import { crearCarrera, listarCarreras } from "@/services/institucion.service";

const crearSchema = z.object({
  nombre: z.string().min(2).max(200),
  codigo: z.string().min(2).max(20),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id } = await params;

  const esSuperAdmin = await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin");
  const esAdmin = await hasRoleInInstitucion(auth.ctx.usuarioId, "admin", id);
  if (!esSuperAdmin && !esAdmin) return forbidden();

  const data = await listarCarreras(id);
  return NextResponse.json({ carreras: data });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: institucion_id } = await params;

  const esSuperAdmin = await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin");
  const esAdmin = await hasRoleInInstitucion(auth.ctx.usuarioId, "admin", institucion_id);
  if (!esSuperAdmin && !esAdmin) return forbidden();

  let body: unknown;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: { codigo: "INVALID_JSON", mensaje: "Cuerpo inválido" } }, { status: 400 }); }

  const parsed = crearSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { codigo: "VALIDATION_ERROR", mensaje: "Datos inválidos", detalles: parsed.error.flatten() } },
      { status: 422 }
    );
  }

  const carrera = await crearCarrera({ ...parsed.data, institucion_id });
  return NextResponse.json({ carrera }, { status: 201 });
}
