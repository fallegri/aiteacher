import { randomBytes } from "crypto";
import { db } from "@/db/client";
import { materias, membresias } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export function generateCodigoInscripcion(): string {
  return randomBytes(3).toString("hex").toUpperCase();
}

export async function validarCodigoInscripcion(
  codigo: string
): Promise<{ valido: boolean; materiaId?: string }> {
  const [materia] = await db
    .select({ id: materias.id })
    .from(materias)
    .where(eq(materias.codigo_inscripcion, codigo.trim().toUpperCase()))
    .limit(1);

  if (!materia) return { valido: false };
  return { valido: true, materiaId: materia.id };
}

export async function puedeGenerarCodigo(
  docenteId: string,
  materiaId: string
): Promise<boolean> {
  const [mem] = await db
    .select()
    .from(membresias)
    .where(
      and(
        eq(membresias.usuario_id, docenteId),
        eq(membresias.rol, "docente"),
        eq(membresias.materia_id, materiaId),
        eq(membresias.estado, "activo")
      )
    )
    .limit(1);
  return !!mem;
}
