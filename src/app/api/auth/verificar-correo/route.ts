import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyEmailToken } from "@/services/auth.service";

const schema = z.object({ token: z.string().min(1) });

export async function POST(req: NextRequest) {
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
      { error: { codigo: "VALIDATION_ERROR", mensaje: "Token requerido" } },
      { status: 422 }
    );
  }

  const result = await verifyEmailToken(parsed.data.token);

  if (!result.ok) {
    const mensaje =
      result.error === "TOKEN_EXPIRED"
        ? "El enlace ha expirado. Solicita uno nuevo."
        : "Enlace inválido.";
    return NextResponse.json(
      { error: { codigo: result.error, mensaje } },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, mensaje: "Correo verificado correctamente." });
}
