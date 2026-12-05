import { db } from "@/db/client";
import {
  entregas, documentos, desbloqueos, revisiones_diarias,
  grupos, materias, auditoria,
} from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";

const MAX_REVISIONES_DIARIAS = 5;
const DOMINIOS_PERMITIDOS_DEFAULT = [
  "vercel.app",
  "netlify.app",
  "github.io",
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fechaHoy(): string {
  return new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
}

export function esPreviewPermitido(url: string, dominioCustom?: string | null): boolean {
  try {
    const { hostname } = new URL(url);
    if (!url.startsWith("https://")) return false;
    const permitidos = [...DOMINIOS_PERMITIDOS_DEFAULT];
    if (dominioCustom) permitidos.push(dominioCustom);
    return permitidos.some((d) => hostname === d || hostname.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

export function esRepoPermitido(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return hostname === "github.com";
  } catch {
    return false;
  }
}

/** Returns the institucion_id-scoped dominio_preview_permitido for a group's materia. */
async function getDominioPermitido(grupoId: string): Promise<string | null> {
  const [row] = await db
    .select({ dominio: materias.dominio_preview_permitido })
    .from(grupos)
    .innerJoin(materias, eq(grupos.materia_id, materias.id))
    .where(eq(grupos.id, grupoId))
    .limit(1);
  return row?.dominio ?? null;
}

// ─── Rate limit ──────────────────────────────────────────────────────────────

export async function conteoRevisionesDiarias(grupoId: string): Promise<number> {
  const hoy = fechaHoy();
  const [row] = await db
    .select({ conteo: revisiones_diarias.conteo })
    .from(revisiones_diarias)
    .where(
      and(
        eq(revisiones_diarias.grupo_id, grupoId),
        eq(revisiones_diarias.fecha, hoy)
      )
    )
    .limit(1);
  return row?.conteo ?? 0;
}

export async function incrementarRevisionDiaria(grupoId: string): Promise<void> {
  const hoy = fechaHoy();
  await db
    .insert(revisiones_diarias)
    .values({ grupo_id: grupoId, fecha: hoy, conteo: 1 })
    .onConflictDoNothing();

  await db
    .update(revisiones_diarias)
    .set({ conteo: sql`${revisiones_diarias.conteo} + 1` })
    .where(
      and(
        eq(revisiones_diarias.grupo_id, grupoId),
        eq(revisiones_diarias.fecha, hoy)
      )
    );
}

// ─── Entregas ────────────────────────────────────────────────────────────────

export async function crearEntregaWeb(
  grupoId: string,
  membresiaId: string,
  data: {
    tipo: "formativa" | "final";
    repo_url: string;
    ref_solicitada?: string;
    preview_url: string;
  }
): Promise<{ ok: true; entrega: typeof entregas.$inferSelect } | { ok: false; error: string }> {
  // Validate repo
  if (!esRepoPermitido(data.repo_url)) {
    return { ok: false, error: "REPO_NO_PERMITIDO" };
  }

  // Validate preview
  const dominioCustom = await getDominioPermitido(grupoId);
  if (!esPreviewPermitido(data.preview_url, dominioCustom)) {
    return { ok: false, error: "PREVIEW_NO_PERMITIDO" };
  }

  // Check daily limit for formative
  if (data.tipo === "formativa") {
    const conteo = await conteoRevisionesDiarias(grupoId);
    if (conteo >= MAX_REVISIONES_DIARIAS) {
      return { ok: false, error: "LIMITE_DIARIO_ALCANZADO" };
    }
  }

  const [entrega] = await db
    .insert(entregas)
    .values({
      grupo_id: grupoId,
      tipo: data.tipo,
      modelo_proyecto: "web",
      repo_url: data.repo_url,
      ref_solicitada: data.ref_solicitada ?? "HEAD",
      preview_url: data.preview_url,
      creada_por: membresiaId,
      bloqueada: data.tipo === "final", // final deliveries start locked
    })
    .returning();

  return { ok: true, entrega };
}

export async function listarEntregas(grupoId: string) {
  return db
    .select()
    .from(entregas)
    .where(eq(entregas.grupo_id, grupoId));
}

export async function getEntrega(id: string) {
  const [entrega] = await db
    .select()
    .from(entregas)
    .where(eq(entregas.id, id))
    .limit(1);
  return entrega ?? null;
}

// ─── Bloqueo / desbloqueo ────────────────────────────────────────────────────

export async function bloquearEntrega(
  entregaId: string,
  membresiaId: string
): Promise<{ ok: boolean; error?: string }> {
  const entrega = await getEntrega(entregaId);
  if (!entrega) return { ok: false, error: "ENTREGA_NOT_FOUND" };
  if (entrega.tipo !== "final") return { ok: false, error: "SOLO_ENTREGA_FINAL" };
  if (entrega.bloqueada) return { ok: false, error: "YA_BLOQUEADA" };

  await db
    .update(entregas)
    .set({ bloqueada: true, actualizada_en: new Date() })
    .where(eq(entregas.id, entregaId));

  return { ok: true };
}

export async function desbloquearEntrega(
  entregaId: string,
  membresiaId: string,
  motivo: string
): Promise<{ ok: boolean; error?: string }> {
  if (!motivo?.trim()) return { ok: false, error: "MOTIVO_REQUIRED" };

  const entrega = await getEntrega(entregaId);
  if (!entrega) return { ok: false, error: "ENTREGA_NOT_FOUND" };
  if (!entrega.bloqueada) return { ok: false, error: "NO_ESTA_BLOQUEADA" };

  await db.transaction(async (tx) => {
    await tx
      .update(entregas)
      .set({ bloqueada: false, actualizada_en: new Date() })
      .where(eq(entregas.id, entregaId));

    await tx.insert(desbloqueos).values({
      entrega_id: entregaId,
      membresia_id: membresiaId,
      motivo: motivo.trim(),
    });

    await tx.insert(auditoria).values({
      accion: "desbloqueo_entrega",
      entidad: "entregas",
      entidad_id: entregaId,
      actor_id: undefined,
      datos: { motivo },
    });
  });

  return { ok: true };
}

// ─── SHA resolution (stub — real impl in Phase 4 with GitHub API) ─────────────

export async function resolverSha(
  repoUrl: string,
  ref: string
): Promise<string> {
  // Phase 4 will call GitHub API to resolve the ref to a commit SHA.
  // For now, return a deterministic stub so the schema constraint is satisfied.
  return `stub-sha-${Buffer.from(`${repoUrl}:${ref}`).toString("base64").slice(0, 20)}`;
}
