/**
 * Manages AI provider configuration for users (personal) and institutions (fallback).
 *
 * Selection order when a review is requested:
 *   1. Student's own personal config → use it.
 *   2. Institution's NVIDIA NIM config → use as fallback.
 *   3. Neither → reject with API_KEY_NO_CONFIGURADA.
 *
 * API Keys are NEVER returned to clients. Only provider, model, and status.
 */
import { db } from "@/db/client";
import {
  configuracion_ia_usuario,
  configuracion_ia_institucional,
  membresias,
  grupos,
  materias,
} from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { encrypt, decrypt } from "@/lib/crypto";
import { getAdapter } from "@/lib/revisores/factory";
import type { CapacidadesModelo } from "@/lib/revisor.types";

export type ConfigIaPublica = {
  proveedor: string;
  modelo: string;
  endpoint_personalizado: string | null;
  capacidades: CapacidadesModelo | null;
  verificado: boolean;
};

export type ConfigIaInterna = ConfigIaPublica & {
  api_key_cifrada: string;
};

// ─── Personal config ──────────────────────────────────────────────────────────

export async function getConfigIaUsuario(usuarioId: string): Promise<ConfigIaPublica | null> {
  const [row] = await db
    .select()
    .from(configuracion_ia_usuario)
    .where(eq(configuracion_ia_usuario.usuario_id, usuarioId))
    .limit(1);

  if (!row) return null;

  return {
    proveedor: row.proveedor,
    modelo: row.modelo,
    endpoint_personalizado: row.endpoint_personalizado,
    capacidades: row.capacidades_verificadas as CapacidadesModelo | null,
    verificado: !!row.verificado_en,
  };
}

export async function upsertConfigIaUsuario(
  usuarioId: string,
  data: {
    proveedor: string;
    modelo: string;
    api_key: string;           // raw — will be encrypted
    endpoint_personalizado?: string;
  }
): Promise<{ ok: boolean; capacidades?: CapacidadesModelo; error?: string }> {
  // Verify connectivity before persisting
  const adapter = getAdapter(data.proveedor);
  let capacidades: CapacidadesModelo;

  try {
    capacidades = await adapter.verificarConectividad({
      proveedor: data.proveedor,
      modelo: data.modelo,
      api_key: data.api_key,
      endpoint: data.endpoint_personalizado,
      capacidades: { texto: true, vision: false, contexto_largo: false },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `VERIFICACION_FALLIDA: ${msg.slice(0, 200)}` };
  }

  const api_key_cifrada = encrypt(data.api_key);

  await db
    .insert(configuracion_ia_usuario)
    .values({
      usuario_id: usuarioId,
      proveedor: data.proveedor,
      modelo: data.modelo,
      api_key_cifrada,
      endpoint_personalizado: data.endpoint_personalizado ?? null,
      capacidades_verificadas: capacidades as unknown as object,
      verificado_en: new Date(),
    })
    .onConflictDoUpdate({
      target: configuracion_ia_usuario.usuario_id,
      set: {
        proveedor: data.proveedor,
        modelo: data.modelo,
        api_key_cifrada,
        endpoint_personalizado: data.endpoint_personalizado ?? null,
        capacidades_verificadas: capacidades as unknown as object,
        verificado_en: new Date(),
        actualizada_en: new Date(),
      },
    });

  return { ok: true, capacidades };
}

export async function deleteConfigIaUsuario(usuarioId: string): Promise<void> {
  await db
    .delete(configuracion_ia_usuario)
    .where(eq(configuracion_ia_usuario.usuario_id, usuarioId));
}

export async function verificarConfigIaUsuario(
  usuarioId: string
): Promise<{ ok: boolean; capacidades?: CapacidadesModelo; error?: string }> {
  const [row] = await db
    .select()
    .from(configuracion_ia_usuario)
    .where(eq(configuracion_ia_usuario.usuario_id, usuarioId))
    .limit(1);

  if (!row) return { ok: false, error: "CONFIG_NO_ENCONTRADA" };

  const adapter = getAdapter(row.proveedor);
  try {
    const capacidades = await adapter.verificarConectividad({
      proveedor: row.proveedor,
      modelo: row.modelo,
      api_key: decrypt(row.api_key_cifrada),
      endpoint: row.endpoint_personalizado ?? undefined,
      capacidades: { texto: true, vision: false, contexto_largo: false },
    });

    await db
      .update(configuracion_ia_usuario)
      .set({
        capacidades_verificadas: capacidades as unknown as object,
        verificado_en: new Date(),
        actualizada_en: new Date(),
      })
      .where(eq(configuracion_ia_usuario.usuario_id, usuarioId));

    return { ok: true, capacidades };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `VERIFICACION_FALLIDA: ${msg.slice(0, 200)}` };
  }
}

// ─── Institutional config ─────────────────────────────────────────────────────

export async function getConfigIaInstitucional(
  institucionId: string
): Promise<ConfigIaPublica | null> {
  const [row] = await db
    .select()
    .from(configuracion_ia_institucional)
    .where(eq(configuracion_ia_institucional.institucion_id, institucionId))
    .limit(1);

  if (!row) return null;

  return {
    proveedor: row.proveedor,
    modelo: row.modelo,
    endpoint_personalizado: null,
    capacidades: row.capacidades_verificadas as CapacidadesModelo | null,
    verificado: !!row.verificado_en,
  };
}

export async function upsertConfigIaInstitucional(
  institucionId: string,
  actorId: string,
  data: { modelo: string; api_key: string }
): Promise<{ ok: boolean; capacidades?: CapacidadesModelo; error?: string }> {
  const adapter = getAdapter("nvidia_nim_institucional");
  let capacidades: CapacidadesModelo;

  try {
    capacidades = await adapter.verificarConectividad({
      proveedor: "nvidia_nim_institucional",
      modelo: data.modelo,
      api_key: data.api_key,
      capacidades: { texto: true, vision: false, contexto_largo: false },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `VERIFICACION_FALLIDA: ${msg.slice(0, 200)}` };
  }

  const api_key_cifrada = encrypt(data.api_key);

  await db
    .insert(configuracion_ia_institucional)
    .values({
      institucion_id: institucionId,
      modelo: data.modelo,
      api_key_cifrada,
      capacidades_verificadas: capacidades as unknown as object,
      verificado_en: new Date(),
      creada_por: actorId,
    })
    .onConflictDoUpdate({
      target: configuracion_ia_institucional.institucion_id,
      set: {
        modelo: data.modelo,
        api_key_cifrada,
        capacidades_verificadas: capacidades as unknown as object,
        verificado_en: new Date(),
        actualizada_en: new Date(),
      },
    });

  return { ok: true, capacidades };
}

// ─── Selection logic (used by revision pipeline) ─────────────────────────────

export type ConfigIaResolved = {
  proveedor: string;
  modelo: string;
  api_key_cifrada: string;
  endpoint_personalizado: string | null;
  capacidades_verificadas: CapacidadesModelo;
  fuente: "personal" | "institucional";
};

/**
 * Resolves the IA config to use for a review:
 * personal → institucional → null.
 * grupoId is used to find the institution when falling back.
 */
export async function resolverConfigIaParaRevision(
  usuarioId: string,
  grupoId: string
): Promise<ConfigIaResolved | null> {
  // 1. Personal config
  const [personal] = await db
    .select()
    .from(configuracion_ia_usuario)
    .where(
      and(
        eq(configuracion_ia_usuario.usuario_id, usuarioId),
        // must have been verified
      )
    )
    .limit(1);

  if (personal?.verificado_en && personal.api_key_cifrada) {
    return {
      proveedor: personal.proveedor,
      modelo: personal.modelo,
      api_key_cifrada: personal.api_key_cifrada,
      endpoint_personalizado: personal.endpoint_personalizado,
      capacidades_verificadas: (personal.capacidades_verificadas as CapacidadesModelo) ??
        { texto: true, vision: false, contexto_largo: false },
      fuente: "personal",
    };
  }

  // 2. Institutional fallback
  const [grupoRow] = await db
    .select({ institucion_id: materias.institucion_id })
    .from(grupos)
    .innerJoin(materias, eq(grupos.materia_id, materias.id))
    .where(eq(grupos.id, grupoId))
    .limit(1);

  if (!grupoRow) return null;

  const [institucional] = await db
    .select()
    .from(configuracion_ia_institucional)
    .where(eq(configuracion_ia_institucional.institucion_id, grupoRow.institucion_id))
    .limit(1);

  if (!institucional?.verificado_en || !institucional.api_key_cifrada) return null;

  return {
    proveedor: institucional.proveedor,
    modelo: institucional.modelo,
    api_key_cifrada: institucional.api_key_cifrada,
    endpoint_personalizado: null,
    capacidades_verificadas: (institucional.capacidades_verificadas as CapacidadesModelo) ??
      { texto: true, vision: false, contexto_largo: false },
    fuente: "institucional",
  };
}
