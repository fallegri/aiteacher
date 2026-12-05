import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, hasRoleInInstitucion, forbidden } from "@/lib/session";
import { crearMateria, listarMaterias } from "@/services/institucion.service";

const crearSchema = z.object({
  institucion_id: z.string().uuid(),
  carrera_id: z.string().uuid().optional(),
  periodo_id: z.string().uuid().optional(),
  nombre: z.string().min(2).max(200),
  codigo_asignatura: z.string().max(20).optional(),
  modelo: z.enum(["web", "grafico"]).default("web"),
  umbral: z.number().int().min(1).max(100).default(85),
  dominio_preview_permitido: z.string().max(200).optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const institucion_id = searchParams.get("institucion_id");

  if (!institucion_id) {
    return NextResponse.json(
      { error: { codigo: "MISSING_PARAM", mensaje: "Se requiere institucion_id" } },
      { status: 422 }
    );
  }

  const esSuperAdmin = await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin");
  const esAdmin = await hasRoleInInstitucion(auth.ctx.usuarioId, "admin", institucion_id);
  const esDocente = await hasRoleInInstitucion(auth.ctx.usuarioId, "docente", institucion_id);
  if (!esSuperAdmin && !esAdmin && !esDocente) return forbidden();

  const data = await listarMaterias(institucion_id);
  return NextResponse.json({ materias: data });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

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

  const { institucion_id } = parsed.data;
  const esSuperAdmin = await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin");
  const esAdmin = await hasRoleInInstitucion(auth.ctx.usuarioId, "admin", institucion_id);
  const esDocente = await hasRoleInInstitucion(auth.ctx.usuarioId, "docente", institucion_id);
  if (!esSuperAdmin && !esAdmin && !esDocente) return forbidden();

  const materia = await crearMateria(parsed.data, auth.ctx.usuarioId);
  return NextResponse.json({ materia }, { status: 201 });
}
