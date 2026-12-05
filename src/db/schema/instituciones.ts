import { pgTable, uuid, text, timestamp, pgEnum } from "drizzle-orm/pg-core";

export const instituciones_estado = pgEnum("instituciones_estado", [
  "pendiente", "activa", "suspendida"
]);

export const instituciones = pgTable("instituciones", {
  id: uuid("id").primaryKey().defaultRandom(),
  nombre: text("nombre").notNull(),
  estado: instituciones_estado("estado").notNull().default("pendiente"),
  creada_por: uuid("creada_por"),
  creada_en: timestamp("creada_en", { withTimezone: true }).notNull().defaultNow(),
  actualizada_en: timestamp("actualizada_en", { withTimezone: true }).notNull().defaultNow(),
});

export type Institucion = typeof instituciones.$inferSelect;
export type NuevaInstitucion = typeof instituciones.$inferInsert;
