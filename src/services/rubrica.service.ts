/**
 * Rubric management — versioned, immutable once published.
 *
 * Weight rules (SPEC §7.3):
 *   - Sum of dimension weights must be exactly 100.
 *   - Sum of criterion weights within a dimension must equal the dimension weight.
 *
 * Questionnaire rules (SPEC §8.3, modelo grafico):
 *   - Min 3 questions, max 10.
 *   - Each question links to at least one criterion.
 *   - palabra_minimas >= 20 enforced at answer time.
 */
import { db } from "@/db/client";
import { rubricas, materias, auditoria } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { z } from "zod";

// ─── Schemas ──────────────────────────────────────────────────────────────────

const criterioSchema = z.object({
  id: z.string().min(1),
  descripcion: z.string().min(1),
  peso: z.number().int().min(1),
  bibliografia: z.array(z.string()).optional(),
  descriptores: z.record(z.string(), z.string()).optional(), // { "1": "...", "2": "...", "3": "...", "4": "..." }
});

const dimensionSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  peso: z.number().int().min(1),
  tipo: z.enum(["semantica", "determinista", "mixta", "visual", "cuestionario"]),
  criterios: z.array(criterioSchema).min(1),
});

const preguntaSchema = z.object({
  id: z.string().min(1),
  enunciado: z.string().min(10),
  criterio_vinculado: z.string().min(1),
  palabras_minimas: z.number().int().min(20).default(50),
  palabras_maximas: z.number().int().max(500).default(300),
  referencia_sugerida: z.string().optional(),
});

export const rubricaContenidoSchema = z.object({
  umbral: z.number().int().min(1).max(100).default(85),
  modelo: z.enum(["web", "grafico"]),
  dimensiones: z.array(dimensionSchema).min(1),
  cuestionario: z.array(preguntaSchema).optional(),
  compuertas: z.array(z.object({
    id: z.string(),
    descripcion: z.string(),
    verificador: z.enum(["axe", "estructural", "semantico"]),
    regla: z.string(),
  })).optional(),
  ejemplos_ancla: z.array(z.object({
    descripcion: z.string(),
    niveles_esperados: z.record(z.string(), z.number()),
  })).optional(),
  bibliografia_global: z.array(z.string()).optional(),
});

export type RubricaContenido = z.infer<typeof rubricaContenidoSchema>;

// ─── Validation ────────────────────────────────────────────────────────────────

export type ResultadoValidacion =
  | { ok: true }
  | { ok: false; errores: string[] };

export function validarPesos(contenido: RubricaContenido): ResultadoValidacion {
  const errores: string[] = [];

  // 1. Sum of dimension weights = 100
  const sumaDimensiones = contenido.dimensiones.reduce((s, d) => s + d.peso, 0);
  if (sumaDimensiones !== 100) {
    errores.push(`La suma de pesos de dimensiones es ${sumaDimensiones}, debe ser exactamente 100.`);
  }

  // 2. Each dimension: sum of criterion weights = dimension weight
  for (const dim of contenido.dimensiones) {
    const sumaCriterios = dim.criterios.reduce((s, c) => s + c.peso, 0);
    if (sumaCriterios !== dim.peso) {
      errores.push(
        `La dimensión "${dim.nombre}" pesa ${dim.peso} pero sus criterios suman ${sumaCriterios}.`
      );
    }
  }

  return errores.length ? { ok: false, errores } : { ok: true };
}

export function validarCuestionario(contenido: RubricaContenido): ResultadoValidacion {
  const errores: string[] = [];

  if (contenido.modelo !== "grafico") {
    // Web rubrics don't need a questionnaire
    return { ok: true };
  }

  const preguntas = contenido.cuestionario ?? [];

  if (preguntas.length < 3) {
    errores.push(`Se requieren al menos 3 preguntas de cuestionario (hay ${preguntas.length}).`);
  }
  if (preguntas.length > 10) {
    errores.push(`Máximo 10 preguntas de cuestionario (hay ${preguntas.length}).`);
  }

  // Each question must link to an existing criterion
  const todosCriterios = new Set(
    contenido.dimensiones.flatMap((d) => d.criterios.map((c) => c.id))
  );
  for (const p of preguntas) {
    if (!todosCriterios.has(p.criterio_vinculado)) {
      errores.push(`La pregunta ${p.id} vincula el criterio ${p.criterio_vinculado} que no existe.`);
    }
    if (p.palabras_maximas <= p.palabras_minimas) {
      errores.push(`La pregunta ${p.id} tiene palabras_maximas <= palabras_minimas.`);
    }
  }

  return errores.length ? { ok: false, errores } : { ok: true };
}

export function validarRubrica(contenido: RubricaContenido): ResultadoValidacion {
  const pesos = validarPesos(contenido);
  if (!pesos.ok) return pesos;
  return validarCuestionario(contenido);
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────

/** Saves a new DRAFT version. The previous published version stays active. */
export async function guardarBorrador(
  materiaId: string,
  contenido: RubricaContenido,
  actorId: string
): Promise<{ ok: true; version: number } | { ok: false; error: string }> {
  const validacion = validarRubrica(contenido);
  if (!validacion.ok) {
    return { ok: false, error: validacion.errores.join(" | ") };
  }

  // Get next version number
  const [ultima] = await db
    .select({ version: rubricas.version })
    .from(rubricas)
    .where(eq(rubricas.materia_id, materiaId))
    .orderBy(desc(rubricas.version))
    .limit(1);

  const nuevaVersion = (ultima?.version ?? 0) + 1;

  const [row] = await db
    .insert(rubricas)
    .values({
      materia_id: materiaId,
      version: nuevaVersion,
      contenido_json: contenido as unknown as object,
      publicada: false,
      creada_por: actorId,
    })
    .returning({ version: rubricas.version });

  return { ok: true, version: row.version };
}

/** Publishes a draft — marks it as the active version and un-publishes others. */
export async function publicarRubrica(
  materiaId: string,
  version: number,
  actorId: string
): Promise<{ ok: boolean; error?: string }> {
  const [borrador] = await db
    .select()
    .from(rubricas)
    .where(
      and(
        eq(rubricas.materia_id, materiaId),
        eq(rubricas.version, version),
        eq(rubricas.publicada, false)
      )
    )
    .limit(1);

  if (!borrador) return { ok: false, error: "BORRADOR_NO_ENCONTRADO" };

  // Re-validate before publishing (contents may have been tampered)
  const contenido = rubricaContenidoSchema.safeParse(borrador.contenido_json);
  if (!contenido.success) {
    return { ok: false, error: "CONTENIDO_INVALIDO" };
  }
  const validacion = validarRubrica(contenido.data);
  if (!validacion.ok) {
    return { ok: false, error: validacion.errores.join(" | ") };
  }

  await db.transaction(async (tx) => {
    // Un-publish all other versions
    await tx
      .update(rubricas)
      .set({ publicada: false, actualizada_en: new Date() })
      .where(eq(rubricas.materia_id, materiaId));

    // Publish this one
    await tx
      .update(rubricas)
      .set({ publicada: true, actualizada_en: new Date() })
      .where(
        and(
          eq(rubricas.materia_id, materiaId),
          eq(rubricas.version, version)
        )
      );

    await tx.insert(auditoria).values({
      actor_id: actorId,
      accion: "publicar_rubrica",
      entidad: "rubricas",
      entidad_id: borrador.id,
      datos: { version, materia_id: materiaId },
    });
  });

  return { ok: true };
}

export async function listarVersiones(materiaId: string) {
  return db
    .select({
      id: rubricas.id,
      version: rubricas.version,
      publicada: rubricas.publicada,
      creada_en: rubricas.creada_en,
    })
    .from(rubricas)
    .where(eq(rubricas.materia_id, materiaId))
    .orderBy(desc(rubricas.version));
}

export async function getRubricaPublicada(materiaId: string) {
  const [row] = await db
    .select()
    .from(rubricas)
    .where(
      and(
        eq(rubricas.materia_id, materiaId),
        eq(rubricas.publicada, true)
      )
    )
    .limit(1);
  return row ?? null;
}

export async function getRubricaPorVersion(materiaId: string, version: number) {
  const [row] = await db
    .select()
    .from(rubricas)
    .where(
      and(
        eq(rubricas.materia_id, materiaId),
        eq(rubricas.version, version)
      )
    )
    .limit(1);
  return row ?? null;
}
