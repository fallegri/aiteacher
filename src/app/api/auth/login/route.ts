import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/client";
import { usuarios, membresias } from "@/db/schema";
import { verifyPassword, createSession } from "@/services/auth.service";
import { eq, and } from "drizzle-orm";

const schema = z.object({
  correo: z.string().email(),
  contrasena: z.string().min(1),
});

const SESSION_COOKIE = "at_session";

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
      { error: { codigo: "VALIDATION_ERROR", mensaje: "Datos inválidos" } },
      { status: 422 }
    );
  }

  const { correo, contrasena } = parsed.data;

  const [usuario] = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.correo, correo))
    .limit(1);

  // Constant-time response to avoid user enumeration
  if (!usuario) {
    await new Promise((r) => setTimeout(r, 200));
    return NextResponse.json(
      { error: { codigo: "INVALID_CREDENTIALS", mensaje: "Correo o contraseña incorrectos" } },
      { status: 401 }
    );
  }

  const valid = await verifyPassword(contrasena, usuario.hash_contrasena);
  if (!valid) {
    return NextResponse.json(
      { error: { codigo: "INVALID_CREDENTIALS", mensaje: "Correo o contraseña incorrectos" } },
      { status: 401 }
    );
  }

  if (!usuario.correo_verificado) {
    return NextResponse.json(
      { error: { codigo: "EMAIL_NOT_VERIFIED", mensaje: "Debes verificar tu correo antes de ingresar" } },
      { status: 403 }
    );
  }

  if (usuario.estado === "suspendido") {
    return NextResponse.json(
      { error: { codigo: "ACCOUNT_SUSPENDED", mensaje: "Cuenta suspendida. Contacta al administrador." } },
      { status: 403 }
    );
  }

  const [mem] = await db
    .select({ estado: membresias.estado })
    .from(membresias)
    .where(and(eq(membresias.usuario_id, usuario.id), eq(membresias.estado, "activo")))
    .limit(1);

  if (!mem) {
    const [pendingMem] = await db
      .select({ estado: membresias.estado })
      .from(membresias)
      .where(
        and(
          eq(membresias.usuario_id, usuario.id),
          eq(membresias.estado, "pendiente_aprobacion")
        )
      )
      .limit(1);

    if (pendingMem) {
      return NextResponse.json(
        { error: { codigo: "PENDING_APPROVAL", mensaje: "Tu cuenta está pendiente de aprobación." } },
        { status: 403 }
      );
    }
    return NextResponse.json(
      { error: { codigo: "NO_ACTIVE_MEMBERSHIP", mensaje: "No tienes acceso activo a ninguna institución." } },
      { status: 403 }
    );
  }

  const ip =
    req.headers.get("x-forwarded-for") ??
    req.headers.get("x-real-ip") ??
    undefined;
  const userAgent = req.headers.get("user-agent") ?? undefined;

  const token = await createSession(usuario.id, ip, userAgent);

  const response = NextResponse.json({
    ok: true,
    usuario: { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo },
  });

  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,                    // siempre true — Vercel siempre es HTTPS
    sameSite: "lax",
    maxAge: 8 * 60 * 60,
    path: "/",
  });

  return response;
}
