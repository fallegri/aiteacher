import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { validateSession } from "@/services/auth.service";
import { aprobarMembresia, rechazarMembresia } from "@/services/aprobacion.service";

const SESSION_COOKIE = "at_session";

const schema = z.discriminatedUnion("accion", [
  z.object({ accion: z.literal("aprobar") }),
  z.object({ accion: z.literal("rechazar"), motivo: z.string().min(1) }),
]);

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ membresiaId: string }> }
) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    return NextResponse.json(
      { error: { codigo: "UNAUTHENTICATED", mensaje: "No autenticado" } },
      { status: 401 }
    );
  }

  const { valid, usuarioId } = await validateSession(token);
  if (!valid || !usuarioId) {
    return NextResponse.json(
      { error: { codigo: "UNAUTHENTICATED", mensaje: "Sesión inválida" } },
      { status: 401 }
    );
  }

  const { membresiaId } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: { codigo: "INVALID_JSON", mensaje: "Cuerpo inválido" } },
      { status: 400 }
    );
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { codigo: "VALIDATION_ERROR", mensaje: "Se requiere accion: aprobar | rechazar" } },
      { status: 422 }
    );
  }

  if (parsed.data.accion === "aprobar") {
    const result = await aprobarMembresia(usuarioId, membresiaId);
    if (!result.ok) {
      const status =
        result.error === "FORBIDDEN"
          ? 403
          : result.error === "MEMBRESIA_NOT_FOUND"
          ? 404
          : 400;
      return NextResponse.json(
        { error: { codigo: result.error, mensaje: result.error } },
        { status }
      );
    }
    return NextResponse.json({ ok: true });
  } else {
    const result = await rechazarMembresia(usuarioId, membresiaId, parsed.data.motivo);
    if (!result.ok) {
      const status =
        result.error === "FORBIDDEN"
          ? 403
          : result.error === "MEMBRESIA_NOT_FOUND"
          ? 404
          : 400;
      return NextResponse.json(
        { error: { codigo: result.error, mensaje: result.error } },
        { status }
      );
    }
    return NextResponse.json({ ok: true });
  }
}
