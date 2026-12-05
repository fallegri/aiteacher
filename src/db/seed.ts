/**
 * Seed — creates the super_admin account if it doesn't exist.
 * Run with: npx tsx src/db/seed.ts
 *
 * Reads from env:
 *   SEED_SUPER_ADMIN_EMAIL    (required)
 *   SEED_SUPER_ADMIN_PASSWORD (required, min 12 chars)
 *   SEED_SUPER_ADMIN_NOMBRE   (optional, default "Super Admin")
 */
import "dotenv/config";
import { db } from "./client";
import { usuarios, membresias } from "./schema";
import { eq, and } from "drizzle-orm";
import { hashPassword } from "../services/auth.service";

async function main() {
  const correo = process.env.SEED_SUPER_ADMIN_EMAIL;
  const contrasena = process.env.SEED_SUPER_ADMIN_PASSWORD;
  const nombre = process.env.SEED_SUPER_ADMIN_NOMBRE ?? "Super Admin";

  if (!correo || !contrasena) {
    console.error("❌  SEED_SUPER_ADMIN_EMAIL and SEED_SUPER_ADMIN_PASSWORD are required.");
    process.exit(1);
  }

  // Check if already exists
  const [existing] = await db
    .select({ id: usuarios.id })
    .from(usuarios)
    .where(eq(usuarios.correo, correo))
    .limit(1);

  if (existing) {
    // Check if super_admin membership exists
    const [mem] = await db
      .select({ id: membresias.id })
      .from(membresias)
      .where(
        and(
          eq(membresias.usuario_id, existing.id),
          eq(membresias.rol, "super_admin")
        )
      )
      .limit(1);

    if (mem) {
      console.log(`✅  Super admin already exists: ${correo}`);
      process.exit(0);
    }

    // User exists but no super_admin membership — add it
    await db.insert(membresias).values({
      usuario_id: existing.id,
      rol: "super_admin",
      estado: "activo",
      aprobada_por: existing.id,
      fecha_aprobacion: new Date(),
    });
    console.log(`✅  Super admin membership added to existing user: ${correo}`);
    process.exit(0);
  }

  const hash_contrasena = await hashPassword(contrasena);

  await db.transaction(async (tx) => {
    const [usuario] = await tx
      .insert(usuarios)
      .values({
        correo,
        nombre,
        hash_contrasena,
        correo_verificado: true, // super_admin is pre-verified
        estado: "activo",
      })
      .returning({ id: usuarios.id });

    await tx.insert(membresias).values({
      usuario_id: usuario.id,
      rol: "super_admin",
      estado: "activo",
      aprobada_por: usuario.id,
      fecha_aprobacion: new Date(),
    });
  });

  console.log(`✅  Super admin created: ${correo}`);
}

main().catch((err) => {
  console.error("❌  Seed failed:", err);
  process.exit(1);
});
