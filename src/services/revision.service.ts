/**
 * Revision pipeline orchestrator.
 *
 * Flow (web model):
 *   en_cola → obteniendo (resolve SHA) → procesando (fetch files, run deterministic checks)
 *   → revisando (LLM) → completado | fallido
 *
 * Each step updates the revision's estado in the DB so the client can poll.
 * The LLM call uses the student's own API Key — never the platform's.
 */
import { db } from "@/db/client";
import {
  revisiones, hallazgos, entregas, grupos, materias,
  membresias, auditoria,
} from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { decrypt } from "@/lib/crypto";
import { getAdapter } from "@/lib/revisores/factory";
import { buildPromptSistema, buildUserMessage, parsearSalidaRevisor } from "@/lib/revisores/base.adapter";
import type { ContextoEntrega, HallazgoDeterminista, SalidaRevisor } from "@/lib/revisor.types";
import { incrementarRevisionDiaria, conteoRevisionesDiarias } from "./entrega.service";
import { resolverConfigIaParaRevision } from "./configuracion-ia.service";

const MAX_REVISIONES_DIARIAS = 5;
const PROMPT_VERSION = "1.0.0";

// ─── State machine helpers ────────────────────────────────────────────────────

async function avanzarEstado(
  revisionId: string,
  estado: string,
  paso_actual?: string
) {
  await db
    .update(revisiones)
    .set({
      estado: estado as "en_cola" | "obteniendo" | "procesando" | "revisando" | "completado" | "fallido",
      paso_actual: paso_actual ?? null,
      ...(estado === "obteniendo" ? { iniciada_en: new Date() } : {}),
    })
    .where(eq(revisiones.id, revisionId));
}

async function marcarFallido(
  revisionId: string,
  error_codigo: string,
  error_detalle: string
) {
  await db
    .update(revisiones)
    .set({
      estado: "fallido",
      error_codigo,
      error_detalle: error_detalle.slice(0, 500),
      completada_en: new Date(),
    })
    .where(eq(revisiones.id, revisionId));
}

// ─── GitHub SHA resolution ────────────────────────────────────────────────────

export async function resolverShaGitHub(
  repoUrl: string,
  ref: string
): Promise<string> {
  // Extract owner/repo from https://github.com/owner/repo
  const match = repoUrl.match(/github\.com\/([^/]+)\/([^/]+)/);
  if (!match) throw new Error("REPO_URL_INVALIDO");

  const [, owner, repo] = match;
  const cleanRepo = repo.replace(/\.git$/, "");
  const apiUrl = `https://api.github.com/repos/${owner}/${cleanRepo}/commits/${ref}`;

  const res = await fetch(apiUrl, {
    headers: {
      "Accept": "application/vnd.github.sha",
      "User-Agent": "aiteacher-revisor/1.0",
    },
  });

  if (!res.ok) {
    if (res.status === 404) throw new Error("REF_NO_ENCONTRADA");
    if (res.status === 403) throw new Error("REPO_SIN_ACCESO");
    throw new Error(`GITHUB_API_ERROR_${res.status}`);
  }

  const sha = await res.text();
  return sha.trim().slice(0, 40); // ensure 40-char SHA
}

// ─── Deterministic checks (stubs — real impl uses axe-core/Lighthouse CLI) ───

export async function ejecutarVerificadoresWeb(
  repoUrl: string,
  sha: string,
  previewUrl: string
): Promise<HallazgoDeterminista[]> {
  // Phase 4 MVP: returns empty array.
  // Phase 5 will spawn isolated processes running axe-core, Lighthouse, ESLint.
  // The interface is stable so the LLM pipeline can receive real results later.
  return [];
}

// ─── GitHub Contents API — fetch repo files at a fixed SHA ────────────────────

const GITHUB_MAX_ARCHIVOS = 50;          // hard cap per review
const GITHUB_MAX_TAMANO_ARCHIVO = 30_000; // 30 KB content per file
const GITHUB_EXT_PERMITIDAS = new Set([
  "ts", "tsx", "js", "jsx", "css", "scss", "html", "json", "md",
  "vue", "svelte", "astro",
]);

function parseRepo(repoUrl: string): { owner: string; repo: string } | null {
  const match = repoUrl.match(/github\.com\/([^/]+)\/([^/]+)/);
  if (!match) return null;
  return { owner: match[1], repo: match[2].replace(/\.git$/, "") };
}

export async function obtenerArchivosRepo(
  repoUrl: string,
  sha: string
): Promise<Array<{ ruta: string; contenido: string }>> {
  const parsed = parseRepo(repoUrl);
  if (!parsed) return [];

  const { owner, repo } = parsed;

  // 1. Fetch the tree recursively at this SHA
  const treeRes = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${sha}?recursive=1`,
    {
      headers: {
        "Accept": "application/vnd.github+json",
        "User-Agent": "aiteacher-revisor/1.0",
        ...(process.env.GITHUB_READ_TOKEN
          ? { "Authorization": `Bearer ${process.env.GITHUB_READ_TOKEN}` }
          : {}),
      },
    }
  );

  if (!treeRes.ok) return [];

  const tree = (await treeRes.json()) as {
    tree: Array<{ path: string; type: string; size?: number }>;
  };

  // 2. Filter: only blobs with allowed extensions, under size cap
  const candidatos = tree.tree.filter((t) => {
    if (t.type !== "blob") return false;
    const ext = t.path.split(".").pop()?.toLowerCase() ?? "";
    if (!GITHUB_EXT_PERMITIDAS.has(ext)) return false;
    if ((t.size ?? 0) > GITHUB_MAX_TAMANO_ARCHIVO) return false;
    // Skip common noise
    if (t.path.includes("node_modules/") || t.path.includes(".next/")) return false;
    return true;
  }).slice(0, GITHUB_MAX_ARCHIVOS);

  // 3. Fetch contents in parallel (batched 10 at a time)
  const archivos: Array<{ ruta: string; contenido: string }> = [];

  for (let i = 0; i < candidatos.length; i += 10) {
    const batch = candidatos.slice(i, i + 10);
    const results = await Promise.allSettled(
      batch.map(async (t) => {
        const blobRes = await fetch(
          `https://api.github.com/repos/${owner}/contents/${t.path}?ref=${sha}`,
          {
            headers: {
              "Accept": "application/vnd.github.raw+json",
              "User-Agent": "aiteacher-revisor/1.0",
              ...(process.env.GITHUB_READ_TOKEN
                ? { "Authorization": `Bearer ${process.env.GITHUB_READ_TOKEN}` }
                : {}),
            },
          }
        );
        if (!blobRes.ok) return null;
        const contenido = await blobRes.text();
        return { ruta: t.path, contenido };
      })
    );

    for (const r of results) {
      if (r.status === "fulfilled" && r.value) archivos.push(r.value);
    }
  }

  return archivos;
}

// ─── Main pipeline ────────────────────────────────────────────────────────────

export async function ejecutarRevision(revisionId: string): Promise<void> {
  // ── Load revision ──────────────────────────────────────────────────────────
  const [revision] = await db
    .select()
    .from(revisiones)
    .where(eq(revisiones.id, revisionId))
    .limit(1);

  if (!revision) throw new Error("REVISION_NOT_FOUND");
  if (revision.estado !== "en_cola") return; // already running or done

  // ── Load entrega ───────────────────────────────────────────────────────────
  const [entrega] = await db
    .select()
    .from(entregas)
    .where(eq(entregas.id, revision.entrega_id))
    .limit(1);

  if (!entrega) {
    await marcarFallido(revisionId, "ENTREGA_NOT_FOUND", "La entrega no existe");
    return;
  }

  // ── Load student's API key (personal → institutional fallback) ────────────
  // The requesting user is stored in entregas.creada_por → membresias.usuario_id
  const [membresiaCreador] = await db
    .select({ usuario_id: membresias.usuario_id })
    .from(membresias)
    .where(eq(membresias.id, entrega.creada_por ?? ""))
    .limit(1)
    .catch(() => []);

  const solicitanteId = membresiaCreador?.usuario_id;

  const configIa = solicitanteId
    ? await resolverConfigIaParaRevision(solicitanteId, entrega.grupo_id)
    : null;

  if (!configIa) {
    await marcarFallido(revisionId, "API_KEY_NO_CONFIGURADA",
      "No hay proveedor de IA configurado (personal o institucional). Configura tu proveedor en el perfil.");
    return;
  }

  // ── Load rúbrica ───────────────────────────────────────────────────────────
  const rubrica = await obtenerRubricaActiva(entrega.grupo_id);
  if (!rubrica) {
    await marcarFallido(revisionId, "RUBRICA_NO_ENCONTRADA", "No hay rúbrica publicada para esta materia.");
    return;
  }

  // ── Check vision capability for grafico model ──────────────────────────────
  if (entrega.modelo_proyecto === "grafico" && !configIa.capacidades_verificadas.vision) {
    await marcarFallido(revisionId, "MODELO_SIN_VISION",
      "El modelo configurado no soporta revisión de imágenes. Configura un modelo con capacidad de visión.");
    return;
  }

  try {
    // ── STEP 1: Obtain snapshot ──────────────────────────────────────────────
    await avanzarEstado(revisionId, "obteniendo", "resolving_sha");

    let sha = entrega.sha_resuelto;
    if (!sha && entrega.repo_url && entrega.ref_solicitada) {
      sha = await resolverShaGitHub(entrega.repo_url, entrega.ref_solicitada);
      await db.update(entregas)
        .set({ sha_resuelto: sha, actualizada_en: new Date() })
        .where(eq(entregas.id, entrega.id));
    }

    // ── STEP 2: Fetch files and run deterministic checks ─────────────────────
    await avanzarEstado(revisionId, "procesando", "fetching_files");

    const archivos = entrega.repo_url && sha
      ? await obtenerArchivosRepo(entrega.repo_url, sha)
      : [];

    const hallazgosDet = entrega.preview_url && sha
      ? await ejecutarVerificadoresWeb(entrega.repo_url ?? "", sha, entrega.preview_url)
      : [];

    // Persist deterministic findings
    if (hallazgosDet.length > 0) {
      await db.insert(hallazgos).values(
        hallazgosDet.map((h) => ({
          revision_id: revisionId,
          origen: h.origen,
          severidad: h.severidad,
          detalle: h.detalle,
          archivo: h.archivo,
          linea: h.linea,
        }))
      );
    }

    // ── STEP 3: LLM review ───────────────────────────────────────────────────
    await avanzarEstado(revisionId, "revisando", "llm_review");

    const iteracionAnterior = await obtenerIteracionAnterior(revision.entrega_id, revisionId);

    const contexto: ContextoEntrega = {
      modelo_proyecto: entrega.modelo_proyecto as "web" | "grafico",
      archivos_codigo: archivos,
      preview_url: entrega.preview_url ?? undefined,
      hallazgos_deterministas: hallazgosDet,
      iteracion_anterior: iteracionAnterior,
    };

    const adapter = getAdapter(configIa.proveedor);
    const decryptedKey = decrypt(configIa.api_key_cifrada);

    const config = {
      proveedor: configIa.proveedor,
      modelo: configIa.modelo,
      api_key: decryptedKey,
      endpoint: configIa.endpoint_personalizado ?? undefined,
      capacidades: configIa.capacidades_verificadas,
    };

    let salida: SalidaRevisor;
    try {
      salida = await adapter.revisar(
        buildPromptSistema(rubrica.contenido_json as object),
        contexto,
        rubrica.contenido_json as object,
        (rubrica.contenido_json as { ejemplos_ancla?: object[] }).ejemplos_ancla ?? [],
        config
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === "SCHEMA_VALIDATION_FAILED" && revision.reintentos < 1) {
        // Retry once
        await db.update(revisiones).set({ reintentos: 1 }).where(eq(revisiones.id, revisionId));
        salida = await adapter.revisar(
          buildPromptSistema(rubrica.contenido_json as object),
          contexto,
          rubrica.contenido_json as object,
          [],
          config
        );
      } else {
        throw err;
      }
    }

    // ── STEP 4: Compute totals and gates ─────────────────────────────────────
    const puntaje_total = salida.puntajes.reduce((sum, p) => sum + p.puntaje_calculado, 0);
    const umbral = (rubrica.contenido_json as { umbral?: number }).umbral ?? 85;
    const aprobada = puntaje_total >= umbral;

    // ── STEP 5: Persist result ────────────────────────────────────────────────
    await db.update(revisiones).set({
      estado: "completado",
      sha: sha ?? null,
      rubrica_version: rubrica.version,
      prompt_version: PROMPT_VERSION,
      modelo_ia: config.modelo,
      proveedor_ia: config.proveedor,
      puntaje_total,
      aprobada,
      resultado_json: salida as unknown as object,
      completada_en: new Date(),
      paso_actual: null,
    }).where(eq(revisiones.id, revisionId));

    // Increment daily counter for formative reviews
    if (entrega.tipo === "formativa") {
      await incrementarRevisionDiaria(entrega.grupo_id);
    }

  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await marcarFallido(revisionId, "REVISION_ERROR", msg);
  }
}

// ─── Helper: get published rubrica for a group's materia ─────────────────────

async function obtenerRubricaActiva(grupoId: string) {
  const { rubricas } = await import("@/db/schema/rubricas");

  const [row] = await db
    .select({ id: rubricas.id, version: rubricas.version, contenido_json: rubricas.contenido_json })
    .from(rubricas)
    .innerJoin(grupos, eq(rubricas.materia_id, grupos.materia_id))
    .where(and(eq(grupos.id, grupoId), eq(rubricas.publicada, true)))
    .orderBy(desc(rubricas.version))
    .limit(1);

  return row ?? null;
}

// ─── Helper: get previous revision output for pattern detection ───────────────

async function obtenerIteracionAnterior(
  entregaId: string,
  currentRevisionId: string
): Promise<SalidaRevisor | null> {
  const [prev] = await db
    .select({ resultado_json: revisiones.resultado_json })
    .from(revisiones)
    .where(
      and(
        eq(revisiones.entrega_id, entregaId),
        eq(revisiones.estado, "completado")
      )
    )
    .orderBy(desc(revisiones.creada_en))
    .limit(1);

  if (!prev?.resultado_json) return null;
  return prev.resultado_json as SalidaRevisor;
}
