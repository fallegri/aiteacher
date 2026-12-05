import { pgTable, uuid, text, timestamp, boolean } from "drizzle-orm/pg-core";
import { usuarios } from "./usuarios";

export const sesiones = pgTable("sesiones", {
  id: uuid("id").primaryKey().defaultRandom(),
  usuario_id: uuid("usuario_id").notNull().references(() => usuarios.id),
  token_hash: text("token_hash").notNull().unique(), // SHA-256 of the cookie token
  expira_en: timestamp("expira_en", { withTimezone: true }).notNull(),
  revocada: boolean("revocada").notNull().default(false),
  ip: text("ip"),
  user_agent: text("user_agent"),
  creada_en: timestamp("creada_en", { withTimezone: true }).notNull().defaultNow(),
  ultima_actividad: timestamp("ultima_actividad", { withTimezone: true }).notNull().defaultNow(),
});

export type Sesion = typeof sesiones.$inferSelect;
export type NuevaSesion = typeof sesiones.$inferInsert;
