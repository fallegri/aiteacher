import { pgTable, uuid, text, timestamp } from "drizzle-orm/pg-core";
import { instituciones } from "./instituciones";

export const carreras = pgTable("carreras", {
  id: uuid("id").primaryKey().defaultRandom(),
  institucion_id: uuid("institucion_id").notNull().references(() => instituciones.id),
  nombre: text("nombre").notNull(),
  codigo: text("codigo").notNull(),
  creada_en: timestamp("creada_en", { withTimezone: true }).notNull().defaultNow(),
});

export type Carrera = typeof carreras.$inferSelect;
export type NuevaCarrera = typeof carreras.$inferInsert;
