import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, hasRoleInInstitucion, forbidden } from "@/lib/session";
import { crearPeriodo, listarPeriodos } from "@/services/institucion.service";

const crearSchema = z.object({
  codigo: z.string().min(2).max(20),
  fecha_inicio: z.string().datetime().optional(),
  fecha_fin: z.string().datetime().optional(),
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

  const data = await listarPeriodos(id);
  return NextResponse.json({ periodos: data });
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

  const periodo = await crearPeriodo({
    institucion_id,
    codigo: parsed.data.codigo,
    fecha_inicio: parsed.data.fecha_inicio ? new Date(parsed.data.fecha_inicio) : undefined,
    fecha_fin: parsed.data.fecha_fin ? new Date(parsed.data.fecha_fin) : undefined,
  });
  return NextResponse.json({ periodo }, { status: 201 });
}
