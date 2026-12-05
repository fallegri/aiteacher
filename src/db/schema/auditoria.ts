import { pgTable, uuid, text, jsonb, timestamp } from "drizzle-orm/pg-core";

export const auditoria = pgTable("auditoria", {
  id: uuid("id").primaryKey().defaultRandom(),
  actor_id: uuid("actor_id"), // nullable: system actions
  institucion_id: uuid("institucion_id"),
  accion: text("accion").notNull(), // e.g. "aprobacion", "rechazo", "cambio_rol"
  entidad: text("entidad").notNull(), // e.g. "membresias"
  entidad_id: uuid("entidad_id"),
  datos: jsonb("datos"), // before/after snapshot
  ip: text("ip"),
  creada_en: timestamp("creada_en", { withTimezone: true }).notNull().defaultNow(),
});

export type Auditoria = typeof auditoria.$inferSelect;
export type NuevaAuditoria = typeof auditoria.$inferInsert;
