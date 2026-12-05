import { NextRequest, NextResponse } from "next/server";
import { requireAuth, forbidden, notFound } from "@/lib/session";
import { puedeGenerarCodigo } from "@/services/inscripcion.service";
import { regenerarCodigo, getMateria } from "@/services/institucion.service";
import { db } from "@/db/client";
import { membresias } from "@/db/schema";
import { eq, and } from "drizzle-orm";

/** POST /api/materias/[id]/codigo-inscripcion — regenera el código (solo el docente de la materia). */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const { id: materiaId } = await params;

  // Find institution of this materia from an active docente membership
  const [mem] = await db
    .select()
    .from(membresias)
    .where(
      and(
        eq(membresias.usuario_id, auth.ctx.usuarioId),
        eq(membresias.materia_id, materiaId),
        eq(membresias.rol, "docente"),
        eq(membresias.estado, "activo")
      )
    )
    .limit(1);

  if (!mem || !mem.institucion_id) return forbidden();

  const puede = await puedeGenerarCodigo(auth.ctx.usuarioId, materiaId);
  if (!puede) return forbidden();

  const materia = await regenerarCodigo(materiaId, mem.institucion_id, auth.ctx.usuarioId);
  if (!materia) return notFound("Materia");

  return NextResponse.json({ codigo_inscripcion: materia.codigo_inscripcion });
}
