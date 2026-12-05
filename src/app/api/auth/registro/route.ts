import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/client";
import { usuarios, membresias } from "@/db/schema";
import { hashPassword, createEmailVerification } from "@/services/auth.service";
import { validarCodigoInscripcion } from "@/services/inscripcion.service";
import { eq } from "drizzle-orm";

const schema = z.object({
  correo: z.string().email(),
  nombre: z.string().min(2).max(100),
  contrasena: z.string().min(12),
  rol: z.enum(["admin", "docente", "estudiante"]),
  institucion_id: z.string().uuid().optional(),
  codigo_inscripcion: z.string().optional(),
});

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
      {
        error: {
          codigo: "VALIDATION_ERROR",
          mensaje: "Datos inválidos",
          detalles: parsed.error.flatten(),
        },
      },
      { status: 422 }
    );
  }

  const { correo, nombre, contrasena, rol, institucion_id, codigo_inscripcion } =
    parsed.data;

  const [existing] = await db
    .select({ id: usuarios.id })
    .from(usuarios)
    .where(eq(usuarios.correo, correo))
    .limit(1);

  if (existing) {
    return NextResponse.json(
      { error: { codigo: "EMAIL_TAKEN", mensaje: "El correo ya está registrado" } },
      { status: 409 }
    );
  }

  if (rol === "estudiante") {
    if (!codigo_inscripcion) {
      return NextResponse.json(
        { error: { codigo: "CODE_REQUIRED", mensaje: "Se requiere código de inscripción" } },
        { status: 422 }
      );
    }
    const { valido } = await validarCodigoInscripcion(codigo_inscripcion);
    if (!valido) {
      return NextResponse.json(
        { error: { codigo: "CODE_INVALID", mensaje: "Código de inscripción inválido" } },
        { status: 422 }
      );
    }
  }

  const hash_contrasena = await hashPassword(contrasena);
  let verificationToken!: string;

  await db.transaction(async (tx) => {
    const [usuario] = await tx
      .insert(usuarios)
      .values({ correo, nombre, hash_contrasena })
      .returning({ id: usuarios.id });

    let materia_id: string | undefined;
    if (rol === "estudiante" && codigo_inscripcion) {
      const { materiaId } = await validarCodigoInscripcion(codigo_inscripcion);
      materia_id = materiaId;
    }

    await tx.insert(membresias).values({
      usuario_id: usuario.id,
      institucion_id: institucion_id ?? null,
      rol,
      materia_id: materia_id ?? null,
      estado: "pendiente_aprobacion",
    });

    verificationToken = await createEmailVerification(usuario.id);
  });

  if (process.env.NODE_ENV === "development") {
    console.log(`[DEV] Verification token for ${correo}: ${verificationToken}`);
  }

  return NextResponse.json(
    { ok: true, mensaje: "Registro exitoso. Verifica tu correo." },
    { status: 201 }
  );
}
