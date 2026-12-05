import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "crypto";
import { db } from "@/db/client";
import { usuarios, sesiones, verificaciones } from "@/db/schema";
import { eq, and, lt } from "drizzle-orm";

const SALT_ROUNDS = 12;
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;    // 8 hours
const VERIFICATION_EXPIRY_MS = 30 * 60 * 1000;      // 30 minutes
const INACTIVITY_DAYS = 180;

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function generateToken(): string {
  return randomBytes(32).toString("hex");
}

export async function hashPassword(password: string): Promise<string> {
  if (password.length < 12) throw new Error("PASSWORD_TOO_SHORT");
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createEmailVerification(usuarioId: string): Promise<string> {
  const token = generateToken();
  const tokenHash = hashToken(token);
  const expiraEn = new Date(Date.now() + VERIFICATION_EXPIRY_MS);

  await db.insert(verificaciones).values({
    usuario_id: usuarioId,
    tipo: "correo",
    token_hash: tokenHash,
    expira_en: expiraEn,
  });

  return token; // raw token — send this by email
}

export async function verifyEmailToken(
  token: string
): Promise<{ ok: boolean; error?: string }> {
  const tokenHash = hashToken(token);
  const now = new Date();

  const [verificacion] = await db
    .select()
    .from(verificaciones)
    .where(
      and(
        eq(verificaciones.token_hash, tokenHash),
        eq(verificaciones.tipo, "correo"),
        eq(verificaciones.usado, false)
      )
    )
    .limit(1);

  if (!verificacion) return { ok: false, error: "TOKEN_NOT_FOUND" };
  if (verificacion.expira_en < now) return { ok: false, error: "TOKEN_EXPIRED" };

  await db.transaction(async (tx) => {
    await tx
      .update(verificaciones)
      .set({ usado: true })
      .where(eq(verificaciones.id, verificacion.id));

    await tx
      .update(usuarios)
      .set({ correo_verificado: true, actualizada_en: new Date() })
      .where(eq(usuarios.id, verificacion.usuario_id));
  });

  return { ok: true };
}

export async function createSession(
  usuarioId: string,
  ip?: string,
  userAgent?: string
): Promise<string> {
  const token = generateToken();
  const tokenHash = hashToken(token);
  const expiraEn = new Date(Date.now() + SESSION_DURATION_MS);

  await db.insert(sesiones).values({
    usuario_id: usuarioId,
    token_hash: tokenHash,
    expira_en: expiraEn,
    ip,
    user_agent: userAgent,
  });

  await db
    .update(usuarios)
    .set({ ultima_actividad: new Date() })
    .where(eq(usuarios.id, usuarioId));

  return token; // raw token — set as cookie value
}

export async function validateSession(token: string): Promise<{
  valid: boolean;
  usuarioId?: string;
  sesionId?: string;
}> {
  const tokenHash = hashToken(token);
  const now = new Date();

  const [sesion] = await db
    .select()
    .from(sesiones)
    .where(
      and(
        eq(sesiones.token_hash, tokenHash),
        eq(sesiones.revocada, false)
      )
    )
    .limit(1);

  if (!sesion) return { valid: false };
  if (sesion.expira_en < now) return { valid: false };

  // Slide expiry on activity
  const newExpiry = new Date(Date.now() + SESSION_DURATION_MS);
  await db
    .update(sesiones)
    .set({ expira_en: newExpiry, ultima_actividad: now })
    .where(eq(sesiones.id, sesion.id));

  return { valid: true, usuarioId: sesion.usuario_id, sesionId: sesion.id };
}

export async function revokeSession(token: string): Promise<void> {
  const tokenHash = hashToken(token);
  await db
    .update(sesiones)
    .set({ revocada: true })
    .where(eq(sesiones.token_hash, tokenHash));
}

export async function suspendInactiveUsers(): Promise<number> {
  const cutoff = new Date(Date.now() - INACTIVITY_DAYS * 24 * 60 * 60 * 1000);
  const result = await db
    .update(usuarios)
    .set({ estado: "suspendido", actualizada_en: new Date() })
    .where(
      and(
        eq(usuarios.estado, "activo"),
        lt(usuarios.ultima_actividad, cutoff)
      )
    );
  // Neon HTTP driver returns rowCount on the result object
  return (result as unknown as { rowCount?: number }).rowCount ?? 0;
}
