import { db } from "@/db/client";
import { instituciones, carreras, periodos, materias, membresias, auditoria } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import type { NuevaInstitucion } from "@/db/schema/instituciones";
import type { NuevaCarrera } from "@/db/schema/carreras";
import type { NuevoPeriodo } from "@/db/schema/periodos";
import type { NuevaMateria } from "@/db/schema/materias";
import { generateCodigoInscripcion } from "./inscripcion.service";

// ─── Institutions ────────────────────────────────────────────────────────────

export async function crearInstitucion(
  data: Pick<NuevaInstitucion, "nombre">,
  actorId: string
) {
  const [inst] = await db
    .insert(instituciones)
    .values({ nombre: data.nombre, creada_por: actorId, estado: "activa" })
    .returning();

  await db.insert(auditoria).values({
    actor_id: actorId,
    institucion_id: inst.id,
    accion: "crear_institucion",
    entidad: "instituciones",
    entidad_id: inst.id,
    datos: { nombre: inst.nombre },
  });

  return inst;
}

export async function listarInstituciones() {
  return db.select().from(instituciones);
}

export async function getInstitucion(id: string) {
  const [inst] = await db
    .select()
    .from(instituciones)
    .where(eq(instituciones.id, id))
    .limit(1);
  return inst ?? null;
}

export async function suspenderInstitucion(id: string, actorId: string) {
  const [inst] = await db
    .update(instituciones)
    .set({ estado: "suspendida", actualizada_en: new Date() })
    .where(eq(instituciones.id, id))
    .returning();

  if (inst) {
    await db.insert(auditoria).values({
      actor_id: actorId,
      institucion_id: id,
      accion: "suspender_institucion",
      entidad: "instituciones",
      entidad_id: id,
    });
  }
  return inst ?? null;
}

// ─── Carreras ────────────────────────────────────────────────────────────────

export async function crearCarrera(
  data: Pick<NuevaCarrera, "nombre" | "codigo" | "institucion_id">
) {
  const [carrera] = await db.insert(carreras).values(data).returning();
  return carrera;
}

export async function listarCarreras(institucionId: string) {
  return db
    .select()
    .from(carreras)
    .where(eq(carreras.institucion_id, institucionId));
}

// ─── Periodos ────────────────────────────────────────────────────────────────

export async function crearPeriodo(
  data: Pick<NuevoPeriodo, "institucion_id" | "codigo" | "fecha_inicio" | "fecha_fin">
) {
  const [periodo] = await db.insert(periodos).values(data).returning();
  return periodo;
}

export async function listarPeriodos(institucionId: string) {
  return db
    .select()
    .from(periodos)
    .where(eq(periodos.institucion_id, institucionId));
}

// ─── Materias ────────────────────────────────────────────────────────────────

export async function crearMateria(
  data: Omit<NuevaMateria, "codigo_inscripcion" | "id" | "creada_en" | "actualizada_en">,
  docenteId: string
) {
  const codigo_inscripcion = generateCodigoInscripcion();

  const [materia] = await db
    .insert(materias)
    .values({ ...data, codigo_inscripcion })
    .returning();

  // Assign the creator as docente of this materia
  await db.insert(membresias).values({
    usuario_id: docenteId,
    institucion_id: data.institucion_id,
    rol: "docente",
    materia_id: materia.id,
    estado: "activo",
    aprobada_por: docenteId,
    fecha_aprobacion: new Date(),
  });

  return materia;
}

export async function listarMaterias(institucionId: string) {
  return db
    .select()
    .from(materias)
    .where(eq(materias.institucion_id, institucionId));
}

export async function getMateria(id: string, institucionId: string) {
  const [materia] = await db
    .select()
    .from(materias)
    .where(
      and(eq(materias.id, id), eq(materias.institucion_id, institucionId))
    )
    .limit(1);
  return materia ?? null;
}

/** Verifies that a materia belongs to the given institution — used for scope checks. */
export async function materiaPertenece(
  materiaId: string,
  institucionId: string
): Promise<boolean> {
  const m = await getMateria(materiaId, institucionId);
  return m !== null;
}

/** Regenerates the inscription code for a materia (docente action). */
export async function regenerarCodigo(
  materiaId: string,
  institucionId: string,
  actorId: string
) {
  const materia = await getMateria(materiaId, institucionId);
  if (!materia) return null;

  const nuevo_codigo = generateCodigoInscripcion();
  const [updated] = await db
    .update(materias)
    .set({ codigo_inscripcion: nuevo_codigo, actualizada_en: new Date() })
    .where(and(eq(materias.id, materiaId), eq(materias.institucion_id, institucionId)))
    .returning();

  await db.insert(auditoria).values({
    actor_id: actorId,
    institucion_id: institucionId,
    accion: "regenerar_codigo_inscripcion",
    entidad: "materias",
    entidad_id: materiaId,
    datos: { codigo_anterior: materia.codigo_inscripcion, codigo_nuevo: nuevo_codigo },
  });

  return updated;
}
