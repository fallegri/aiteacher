import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, forbidden } from "@/lib/session";
import { esMiembro, esJefe } from "@/services/grupo.service";
import { crearEntregaWeb, listarEntregas } from "@/services/entrega.service";
import { db } from "@/db/client";
import { membresias } from "@/db/schema";
import { eq, and } from "drizzle-orm";

const crearSchema = z.object({
  grupo_id: z.string().uuid(),
  tipo: z.enum(["formativa", "final"]),
  modelo_proyecto: z.enum(["web"]).default("web"), // grafico in Phase 4
  repo_url: z.string().url(),
  ref_solicitada: z.string().optional(),
  preview_url: z.string().url(),
});

/** GET /api/entregas?grupo_id=... */
export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const grupo_id = searchParams.get("grupo_id");
  if (!grupo_id) {
    return NextResponse.json({ error: { codigo: "MISSING_PARAM", mensaje: "Se requiere grupo_id" } }, { status: 422 });
  }

  const miembro = await esMiembro(auth.ctx.usuarioId, grupo_id);
  if (!miembro) return forbidden();

  const data = await listarEntregas(grupo_id);
  return NextResponse.json({ entregas: data });
}

/** POST /api/entregas */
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

  const { grupo_id, tipo } = parsed.data;

  // Only group members can submit
  const miembro = await esMiembro(auth.ctx.usuarioId, grupo_id);
  if (!miembro) return forbidden();

  // Only jefe can submit final delivery
  if (tipo === "final") {
    const jefe = await esJefe(auth.ctx.usuarioId, grupo_id);
    if (!jefe) {
      return NextResponse.json(
        { error: { codigo: "SOLO_JEFE", mensaje: "Solo el jefe de grupo puede registrar la entrega final" } },
        { status: 403 }
      );
    }
  }

  // Find the caller's membresía_id for this group
  const membresiaUsuario = await db
    .select({ id: membresias.id })
    .from(membresias)
    .where(and(eq(membresias.usuario_id, auth.ctx.usuarioId), eq(membresias.estado, "activo")))
    .limit(1);

  if (!membresiaUsuario.length) return forbidden();
  const membresiaId = membresiaUsuario[0].id;

  const result = await crearEntregaWeb(grupo_id, membresiaId, {
    tipo,
    repo_url: parsed.data.repo_url,
    ref_solicitada: parsed.data.ref_solicitada,
    preview_url: parsed.data.preview_url,
  });

  if (!result.ok) {
    const status = result.error === "LIMITE_DIARIO_ALCANZADO" ? 429 : 422;
    return NextResponse.json({ error: { codigo: result.error, mensaje: result.error } }, { status });
  }

  return NextResponse.json({ entrega: result.entrega }, { status: 201 });
}
