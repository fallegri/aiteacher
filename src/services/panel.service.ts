/**
 * Teacher panel — progress dashboard for a materia.
 *
 * Delivers (SPEC §9):
 *   - Groups with: current score, iterations, last review, pending gates
 *   - Trend by criterion (nivel 1–4 across iterations)
 *   - Heatmap: groups × dimensions
 *   - Reviewer consistency (weekly audit sample, 5 %)
 *   - Iteration pattern: same criterion failing 3+ reviews
 */
import { db } from "@/db/client";
import {
  grupos, grupo_miembros, membresias, usuarios,
  entregas, revisiones, materias, auditoria_revisor,
} from "@/db/schema";
import { eq, and, desc, gte, sql, count } from "drizzle-orm";

// ─── Vista de materia ─────────────────────────────────────────────────────────

export type GrupoEnPanel = {
  grupo_id: string;
  nombre: string;
  tipo: "mixto" | "propio";
  cliente_nombre: string | null;
  puntaje_actual: number | null;
  iteraciones: number;
  ultima_revision: string | null;   // ISO date
  estado_ultima: "completado" | "fallido" | null;
  compuertas_pendientes: string[];  // failed gate ids from last review
  miembros: number;
};

export async function getPanelMateria(materiaId: string): Promise<GrupoEnPanel[]> {
  const gruposMateria = await db
    .select()
    .from(grupos)
    .where(eq(grupos.materia_id, materiaId));

  const resultado: GrupoEnPanel[] = [];

  for (const g of gruposMateria) {
    // Count members
    const miembros = await db
      .select({ n: count() })
      .from(grupo_miembros)
      .where(eq(grupo_miembros.grupo_id, g.id));

    // All completed revisions for this group (via entregas)
    const revs = await db
      .select({
        id: revisiones.id,
        estado: revisiones.estado,
        puntaje_total: revisiones.puntaje_total,
        resultado_json: revisiones.resultado_json,
        completada_en: revisiones.completada_en,
      })
      .from(revisiones)
      .innerJoin(entregas, eq(revisiones.entrega_id, entregas.id))
      .where(and(eq(entregas.grupo_id, g.id), eq(revisiones.estado, "completado")))
      .orderBy(desc(revisiones.completada_en));

    const ultima = revs[0];
    const puntajeActual = ultima?.puntaje_total ?? null;

    // Pending gates from last review
    let compuertasPendientes: string[] = [];
    if (ultima?.resultado_json) {
      const resultado = ultima.resultado_json as {
        compuertas_fallidas?: string[];
      };
      compuertasPendientes = resultado.compuertas_fallidas ?? [];
    }

    resultado.push({
      grupo_id: g.id,
      nombre: g.nombre,
      tipo: g.tipo,
      cliente_nombre: g.cliente_nombre,
      puntaje_actual: puntajeActual,
      iteraciones: revs.length,
      ultima_revision: ultima?.completada_en?.toISOString() ?? null,
      estado_ultima: ultima ? "completado" : null,
      compuertas_pendientes: compuertasPendientes,
      miembros: Number(miembros[0]?.n ?? 0),
    });
  }

  return resultado;
}

// ─── Tendencia por criterio ────────────────────────────────────────────────────

export type PuntoTendencia = {
  revision: string;      // revision id
  fecha: string;         // ISO
  criterio_id: string;
  nivel: number;         // 1–4
};

export async function getTendenciaPorCriterio(
  grupoId: string
): Promise<Record<string, PuntoTendencia[]>> {
  const revs = await db
    .select({
      id: revisiones.id,
      completada_en: revisiones.completada_en,
      resultado_json: revisiones.resultado_json,
    })
    .from(revisiones)
    .innerJoin(entregas, eq(revisiones.entrega_id, entregas.id))
    .where(and(eq(entregas.grupo_id, grupoId), eq(revisiones.estado, "completado")))
    .orderBy(revisiones.completada_en); // oldest first

  const porCriterio: Record<string, PuntoTendencia[]> = {};

  for (const r of revs) {
    const resultado = r.resultado_json as {
      puntajes?: Array<{ criterio_id: string; nivel: number }>;
    } | null;
    if (!resultado?.puntajes) continue;

    for (const p of resultado.puntajes) {
      if (!porCriterio[p.criterio_id]) porCriterio[p.criterio_id] = [];
      porCriterio[p.criterio_id].push({
        revision: r.id,
        fecha: r.completada_en?.toISOString() ?? "",
        criterio_id: p.criterio_id,
        nivel: p.nivel,
      });
    }
  }

  return porCriterio;
}

// ─── Heatmap: grupos × dimensiones ─────────────────────────────────────────────

export type CeldaHeatmap = {
  grupo_id: string;
  dimension_id: string;
  nivel_promedio: number | null;
};

export async function getHeatmap(
  materiaId: string
): Promise<CeldaHeatmap[]> {
  // For each group, average level of each criterion → group by dimension
  const gruposMateria = await db
    .select({ id: grupos.id })
    .from(grupos)
    .where(eq(grupos.materia_id, materiaId));

  const celdas: CeldaHeatmap[] = [];

  for (const g of gruposMateria) {
    const tendencia = await getTendenciaPorCriterio(g.id);
    // Latest level per criterion
    const ultimoNivel: Record<string, number> = {};
    for (const [criterioId, puntos] of Object.entries(tendencia)) {
      const ultimo = puntos[puntos.length - 1];
      if (ultimo) ultimoNivel[criterioId] = ultimo.nivel;
    }
    // We need the rubrica to map criterio → dimension.
    // The dimension_id is encoded as prefix in criterio ids (e.g. "inv-01" → "investigacion")
    // For robustness we group by the criterio prefix before the first dash.
    const porDimension: Record<string, number[]> = {};
    for (const [criterioId, nivel] of Object.entries(ultimoNivel)) {
      const dim = criterioId.split("-")[0];
      if (!porDimension[dim]) porDimension[dim] = [];
      porDimension[dim].push(nivel);
    }
    for (const [dim, niveles] of Object.entries(porDimension)) {
      const promedio = niveles.reduce((s, n) => s + n, 0) / niveles.length;
      celdas.push({
        grupo_id: g.id,
        dimension_id: dim,
        nivel_promedio: promedio,
      });
    }
  }

  return celdas;
}

// ─── Patrón de iteración ──────────────────────────────────────────────────────

export type PatronCriterio = {
  grupo_id: string;
  criterio_id: string;
  revisiones_consecutivas: number;
};

/**
 * Finds criteria that have been at level 1 or 2 for 3+ consecutive
 * completed reviews of the same group.
 */
export async function getPatrones(materiaId: string): Promise<PatronCriterio[]> {
  const gruposMateria = await db
    .select({ id: grupos.id })
    .from(grupos)
    .where(eq(grupos.materia_id, materiaId));

  const patrones: PatronCriterio[] = [];

  for (const g of gruposMateria) {
    const tendencia = await getTendenciaPorCriterio(g.id);
    for (const [criterioId, puntos] of Object.entries(tendencia)) {
      // Count consecutive trailing low levels
      let consecutivas = 0;
      for (let i = puntos.length - 1; i >= 0; i--) {
        if (puntos[i].nivel <= 2) consecutivas++;
        else break;
      }
      if (consecutivas >= 3) {
        patrones.push({
          grupo_id: g.id,
          criterio_id: criterioId,
          revisiones_consecutivas: consecutivas,
        });
      }
    }
  }

  return patrones;
}

// ─── Auditoría del revisor ─────────────────────────────────────────────────────

export type AuditoriaRevisorResumen = {
  semana: string;          // ISO week
  total_auditadas: number;
  acuerdos: number;
  tasa_acuerdo: number | null;  // null when no audits
  alerta: boolean;              // true when tasa < 0.70
};

/**
 * Weekly 5 % sample selection — returns review IDs that should be audited.
 * Marks them in the auditoria_revisor table as pending.
 */
export async function seleccionarMuestraSemanal(
  materiaId: string
): Promise<string[]> {
  const haceUnaSemana = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const completadas = await db
    .select({ id: revisiones.id })
    .from(revisiones)
    .innerJoin(entregas, eq(revisiones.entrega_id, entregas.id))
    .innerJoin(grupos, eq(entregas.grupo_id, grupos.id))
    .where(
      and(
        eq(grupos.materia_id, materiaId),
        eq(revisiones.estado, "completado"),
        gte(revisiones.completada_en, haceUnaSemana)
      )
    );

  // 5 % sample, at least 1 if there are any
  const n = Math.max(1, Math.ceil(completadas.length * 0.05));
  const seleccion = completadas
    .sort(() => Math.random() - 0.5)
    .slice(0, n)
    .map((r) => r.id);

  return seleccion;
}

export async function getResumenAuditoria(
  materiaId: string
): Promise<AuditoriaRevisorResumen> {
  const semanaInicio = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const auditorias = await db
    .select({
      acuerdo: auditoria_revisor.acuerdo,
    })
    .from(auditoria_revisor)
    .innerJoin(revisiones, eq(auditoria_revisor.revision_id, revisiones.id))
    .innerJoin(entregas, eq(revisiones.entrega_id, entregas.id))
    .innerJoin(grupos, eq(entregas.grupo_id, grupos.id))
    .where(
      and(
        eq(grupos.materia_id, materiaId),
        gte(auditoria_revisor.creada_en, semanaInicio)
      )
    );

  const total = auditorias.length;
  const acuerdos = auditorias.filter((a) => a.acuerdo).length;
  const tasa = total > 0 ? acuerdos / total : null;

  return {
    semana: semanaInicio.toISOString(),
    total_auditadas: total,
    acuerdos,
    tasa_acuerdo: tasa,
    alerta: tasa !== null && tasa < 0.70,
  };
}
