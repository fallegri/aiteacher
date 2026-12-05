import { pgTable, uuid, text, timestamp, boolean, pgEnum } from "drizzle-orm/pg-core";
import { usuarios } from "./usuarios";

export const verificaciones_tipo = pgEnum("verificaciones_tipo", [
  "correo", "reset_contrasena"
]);

export const verificaciones = pgTable("verificaciones", {
  id: uuid("id").primaryKey().defaultRandom(),
  usuario_id: uuid("usuario_id").notNull().references(() => usuarios.id),
  tipo: verificaciones_tipo("tipo").notNull(),
  token_hash: text("token_hash").notNull().unique(), // SHA-256 of the one-time token
  expira_en: timestamp("expira_en", { withTimezone: true }).notNull(),
  usado: boolean("usado").notNull().default(false),
  creada_en: timestamp("creada_en", { withTimezone: true }).notNull().defaultNow(),
});

export type Verificacion = typeof verificaciones.$inferSelect;
export type NuevaVerificacion = typeof verificaciones.$inferInsert;
