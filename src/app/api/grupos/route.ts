import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, hasRoleInInstitucion, forbidden } from "@/lib/session";
import { crearGrupo, listarGrupos } from "@/services/grupo.service";
import { db } from "@/db/client";
import { materias } from "@/db/schema";
import { eq } from "drizzle-orm";

const crearSchema = z.object({
  materia_id: z.string().uuid(),
  nombre: z.string().min(1).max(100),
  tipo: z.enum(["mixto", "propio"]).default("propio"),
  cliente_nombre: z.string().max(200).optional(),
  cliente_contacto: z.string().max(500).optional(),
  brief_academico: z.string().max(2000).optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const materia_id = searchParams.get("materia_id");
  if (!materia_id) {
    return NextResponse.json(
      { error: { codigo: "MISSING_PARAM", mensaje: "Se requiere materia_id" } },
      { status: 422 }
    );
  }

  const [materia] = await db
    .select({ institucion_id: materias.institucion_id })
    .from(materias)
    .where(eq(materias.id, materia_id))
    .limit(1);

  if (!materia) {
    return NextResponse.json({ error: { codigo: "NOT_FOUND", mensaje: "Materia no encontrada" } }, { status: 404 });
  }

  const { institucion_id } = materia;
  const puedeVer =
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin")) ||
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "admin", institucion_id)) ||
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "docente", institucion_id));

  if (!puedeVer) return forbidden();

  const data = await listarGrupos(materia_id);
  return NextResponse.json({ grupos: data });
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

  const [materia] = await db
    .select({ institucion_id: materias.institucion_id })
    .from(materias)
    .where(eq(materias.id, parsed.data.materia_id))
    .limit(1);

  if (!materia) {
    return NextResponse.json({ error: { codigo: "NOT_FOUND", mensaje: "Materia no encontrada" } }, { status: 404 });
  }

  const { institucion_id } = materia;
  const puedeCrear =
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin")) ||
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "admin", institucion_id)) ||
    (await hasRoleInInstitucion(auth.ctx.usuarioId, "docente", institucion_id));

  if (!puedeCrear) return forbidden();

  const { cliente_contacto, ...rest } = parsed.data;
  const grupo = await crearGrupo(rest, cliente_contacto, auth.ctx.usuarioId);
  return NextResponse.json({ grupo }, { status: 201 });
}
