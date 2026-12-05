/**
 * Personal AI configuration management.
 * The API Key is write-only: GET returns metadata, never the key.
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/session";
import {
  getConfigIaUsuario, upsertConfigIaUsuario,
  deleteConfigIaUsuario, verificarConfigIaUsuario,
} from "@/services/configuracion-ia.service";

const upsertSchema = z.object({
  proveedor: z.enum([
    "anthropic", "gemini", "grok", "nvidia_nim", "ollama", "lm_studio",
  ]),
  modelo: z.string().min(1).max(100),
  api_key: z.string().min(1).max(500),
  endpoint_personalizado: z.string().url().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const config = await getConfigIaUsuario(auth.ctx.usuarioId);

  // Never expose the API Key — only metadata
  return NextResponse.json({ configuracion: config });
}

export async function PUT(req: NextRequest) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: { codigo: "INVALID_JSON", mensaje: "Cuerpo inválido" } }, { status: 400 }); }

  const parsed = upsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { codigo: "VALIDATION_ERROR", mensaje: "Datos inválidos", detalles: parsed.error.flatten() } },
      { status: 422 }
    );
  }

  const result = await upsertConfigIaUsuario(auth.ctx.usuarioId, parsed.data);

  if (!result.ok) {
    const errorCodigo = result.error?.split(":")[0] ?? "VERIFICACION_FALLIDA";
    return NextResponse.json(
      { error: { codigo: errorCodigo, mensaje: "La clave no pudo ser verificada. Verifica proveedor, modelo y clave." } },
      { status: 422 }
    );
  }

  return NextResponse.json({ ok: true, capacidades: result.capacidades });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  await deleteConfigIaUsuario(auth.ctx.usuarioId);
  return NextResponse.json({ ok: true });
}

export async function POST(req: NextRequest) {
  // POST = force re-verification
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const result = await verificarConfigIaUsuario(auth.ctx.usuarioId);

  if (!result.ok) {
    return NextResponse.json(
      { error: { codigo: "VERIFICACION_FALLIDA", mensaje: "No se pudo verificar la configuración actual." } },
      { status: 422 }
    );
  }

  return NextResponse.json({ ok: true, capacidades: result.capacidades });
}
