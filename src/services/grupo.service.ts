import { db } from "@/db/client";
import {
  grupos, grupo_miembros, membresias, materias, auditoria,
} from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { encrypt, decrypt } from "@/lib/crypto";
import type { NuevoGrupo } from "@/db/schema/grupos";

const MAX_MIEMBROS = 6;

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Returns true if the user is an active member of the group. */
export async function esMiembro(usuarioId: string, grupoId: string): Promise<boolean> {
  const membresiaUsuario = await db
    .select({ id: membresias.id })
    .from(membresias)
    .where(and(eq(membresias.usuario_id, usuarioId), eq(membresias.estado, "activo")))
    .limit(10);

  if (!membresiaUsuario.length) return false;

  const ids = membresiaUsuario.map((m) => m.id);
  for (const mid of ids) {
    const [rel] = await db
      .select()
      .from(grupo_miembros)
      .where(and(eq(grupo_miembros.grupo_id, grupoId), eq(grupo_miembros.membresia_id, mid)))
      .limit(1);
    if (rel) return true;
  }
  return false;
}

/** Returns true if the user is the jefe of the group. */
export async function esJefe(usuarioId: string, grupoId: string): Promise<boolean> {
  const [grupo] = await db
    .select({ jefe_membresia_id: grupos.jefe_membresia_id })
    .from(grupos)
    .where(eq(grupos.id, grupoId))
    .limit(1);

  if (!grupo?.jefe_membresia_id) return false;

  const [mem] = await db
    .select({ id: membresias.id })
    .from(membresias)
    .where(
      and(
        eq(membresias.id, grupo.jefe_membresia_id),
        eq(membresias.usuario_id, usuarioId),
        eq(membresias.estado, "activo")
      )
    )
    .limit(1);

  return !!mem;
}

/** Returns the institucion_id of a grupo via its materia. */
export async function getInstitucionDeGrupo(grupoId: string): Promise<string | null> {
  const [row] = await db
    .select({ institucion_id: materias.institucion_id })
    .from(grupos)
    .innerJoin(materias, eq(grupos.materia_id, materias.id))
    .where(eq(grupos.id, grupoId))
    .limit(1);
  return row?.institucion_id ?? null;
}

// ─── CRUD ────────────────────────────────────────────────────────────────────

export async function crearGrupo(
  data: Pick<NuevoGrupo, "materia_id" | "nombre" | "tipo" | "cliente_nombre" | "brief_academico">,
  clienteContacto: string | undefined,
  actorId: string
) {
  const cliente_contacto_cifrado = clienteContacto
    ? encrypt(clienteContacto)
    : undefined;

  const [grupo] = await db
    .insert(grupos)
    .values({ ...data, cliente_contacto_cifrado })
    .returning();

  await db.insert(auditoria).values({
    actor_id: actorId,
    accion: "crear_grupo",
    entidad: "grupos",
    entidad_id: grupo.id,
    datos: { nombre: grupo.nombre, materia_id: grupo.materia_id },
  });

  return grupo;
}

export async function listarGrupos(materiaId: string) {
  return db.select().from(grupos).where(eq(grupos.materia_id, materiaId));
}

export async function getGrupo(id: string) {
  const [grupo] = await db.select().from(grupos).where(eq(grupos.id, id)).limit(1);
  return grupo ?? null;
}

/** Returns the group with decrypted client contact — only for authorised callers. */
export async function getGrupoConContacto(id: string) {
  const grupo = await getGrupo(id);
  if (!grupo) return null;
  return {
    ...grupo,
    cliente_contacto: grupo.cliente_contacto_cifrado
      ? decrypt(grupo.cliente_contacto_cifrado)
      : null,
    cliente_contacto_cifrado: undefined,
  };
}

export async function agregarMiembro(
  grupoId: string,
  membresiaId: string
): Promise<{ ok: boolean; error?: string }> {
  // Check group size
  const miembros = await db
    .select()
    .from(grupo_miembros)
    .where(eq(grupo_miembros.grupo_id, grupoId));

  if (miembros.length >= MAX_MIEMBROS) {
    return { ok: false, error: "GRUPO_LLENO" };
  }

  // Check not already a member
  const [existing] = await db
    .select()
    .from(grupo_miembros)
    .where(
      and(
        eq(grupo_miembros.grupo_id, grupoId),
        eq(grupo_miembros.membresia_id, membresiaId)
      )
    )
    .limit(1);

  if (existing) return { ok: false, error: "YA_ES_MIEMBRO" };

  await db.insert(grupo_miembros).values({ grupo_id: grupoId, membresia_id: membresiaId });
  return { ok: true };
}

export async function asignarJefe(
  grupoId: string,
  membresiaId: string,
  actorId: string
): Promise<{ ok: boolean; error?: string }> {
  // Verify the membership is an active member of the group
  const [rel] = await db
    .select()
    .from(grupo_miembros)
    .where(
      and(
        eq(grupo_miembros.grupo_id, grupoId),
        eq(grupo_miembros.membresia_id, membresiaId)
      )
    )
    .limit(1);

  if (!rel) return { ok: false, error: "NO_ES_MIEMBRO" };

  await db.transaction(async (tx) => {
    await tx
      .update(grupos)
      .set({ jefe_membresia_id: membresiaId, actualizada_en: new Date() })
      .where(eq(grupos.id, grupoId));

    await tx.insert(auditoria).values({
      actor_id: actorId,
      accion: "asignar_jefe",
      entidad: "grupos",
      entidad_id: grupoId,
      datos: { nueva_membresia_jefe: membresiaId },
    });
  });

  return { ok: true };
}

export async function listarMiembros(grupoId: string) {
  return db
    .select({
      membresia_id: grupo_miembros.membresia_id,
      unido_en: grupo_miembros.unido_en,
      usuario_id: membresias.usuario_id,
      rol: membresias.rol,
      estado: membresias.estado,
    })
    .from(grupo_miembros)
    .innerJoin(membresias, eq(grupo_miembros.membresia_id, membresias.id))
    .where(eq(grupo_miembros.grupo_id, grupoId));
}
