import { db } from "@/db/client";
import { membresias, auditoria } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import type { Membresia } from "@/db/schema/membresias";

export type AprobacionResult = { ok: true } | { ok: false; error: string };

/**
 * Returns true if `aprobadorId` has the right to approve `membresia`.
 *
 * Approval chain:
 *   super_admin → approves admins (any institution)
 *   admin       → approves docentes (same institution)
 *   docente     → approves estudiantes (their own materia)
 */
export async function puedeAprobar(
  aprobadorId: string,
  membresia: Membresia
): Promise<boolean> {
  const aprobadorMembresiastas = await db
    .select()
    .from(membresias)
    .where(
      and(
        eq(membresias.usuario_id, aprobadorId),
        eq(membresias.estado, "activo")
      )
    );

  for (const am of aprobadorMembresiastas) {
    if (am.rol === "super_admin" && membresia.rol === "admin") return true;

    if (
      am.rol === "admin" &&
      membresia.rol === "docente" &&
      am.institucion_id === membresia.institucion_id
    ) return true;

    if (
      am.rol === "docente" &&
      membresia.rol === "estudiante" &&
      membresia.materia_id !== null
    ) {
      const [membresiaDocente] = await db
        .select()
        .from(membresias)
        .where(
          and(
            eq(membresias.usuario_id, aprobadorId),
            eq(membresias.rol, "docente"),
            eq(membresias.estado, "activo"),
            eq(membresias.materia_id, membresia.materia_id!)
          )
        )
        .limit(1);
      if (membresiaDocente) return true;
    }
  }

  return false;
}

export async function aprobarMembresia(
  aprobadorId: string,
  membresiaId: string
): Promise<AprobacionResult> {
  const [membresia] = await db
    .select()
    .from(membresias)
    .where(eq(membresias.id, membresiaId))
    .limit(1);

  if (!membresia) return { ok: false, error: "MEMBRESIA_NOT_FOUND" };
  if (membresia.estado !== "pendiente_aprobacion")
    return { ok: false, error: "MEMBRESIA_NOT_PENDING" };

  const puede = await puedeAprobar(aprobadorId, membresia);
  if (!puede) return { ok: false, error: "FORBIDDEN" };

  await db.transaction(async (tx) => {
    await tx
      .update(membresias)
      .set({
        estado: "activo",
        aprobada_por: aprobadorId,
        fecha_aprobacion: new Date(),
        actualizada_en: new Date(),
      })
      .where(eq(membresias.id, membresiaId));

    await tx.insert(auditoria).values({
      actor_id: aprobadorId,
      institucion_id: membresia.institucion_id ?? undefined,
      accion: "aprobacion",
      entidad: "membresias",
      entidad_id: membresiaId,
      datos: { estado_anterior: "pendiente_aprobacion", estado_nuevo: "activo" },
    });
  });

  return { ok: true };
}

export async function rechazarMembresia(
  aprobadorId: string,
  membresiaId: string,
  motivo: string
): Promise<AprobacionResult> {
  if (!motivo?.trim()) return { ok: false, error: "MOTIVO_REQUIRED" };

  const [membresia] = await db
    .select()
    .from(membresias)
    .where(eq(membresias.id, membresiaId))
    .limit(1);

  if (!membresia) return { ok: false, error: "MEMBRESIA_NOT_FOUND" };
  if (membresia.estado !== "pendiente_aprobacion")
    return { ok: false, error: "MEMBRESIA_NOT_PENDING" };

  const puede = await puedeAprobar(aprobadorId, membresia);
  if (!puede) return { ok: false, error: "FORBIDDEN" };

  await db.transaction(async (tx) => {
    await tx
      .update(membresias)
      .set({
        estado: "rechazado",
        motivo_rechazo: motivo.trim(),
        actualizada_en: new Date(),
      })
      .where(eq(membresias.id, membresiaId));

    await tx.insert(auditoria).values({
      actor_id: aprobadorId,
      institucion_id: membresia.institucion_id ?? undefined,
      accion: "rechazo",
      entidad: "membresias",
      entidad_id: membresiaId,
      datos: { motivo, estado_anterior: "pendiente_aprobacion", estado_nuevo: "rechazado" },
    });
  });

  return { ok: true };
}
