import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, hasRoleInInstitucion, forbidden } from "@/lib/session";
import { crearInstitucion, listarInstituciones } from "@/services/institucion.service";

const crearSchema = z.object({
  nombre: z.string().min(2).max(200),
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const esSuperAdmin = await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin");
  if (!esSuperAdmin) return forbidden();

  const data = await listarInstituciones();
  return NextResponse.json({ instituciones: data });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const esSuperAdmin = await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin");
  if (!esSuperAdmin) return forbidden();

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

  const inst = await crearInstitucion(parsed.data, auth.ctx.usuarioId);
  return NextResponse.json({ institucion: inst }, { status: 201 });
}
