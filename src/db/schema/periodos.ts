import { pgTable, uuid, text, timestamp } from "drizzle-orm/pg-core";
import { instituciones } from "./instituciones";

export const periodos = pgTable("periodos", {
  id: uuid("id").primaryKey().defaultRandom(),
  institucion_id: uuid("institucion_id").notNull().references(() => instituciones.id),
  codigo: text("codigo").notNull(), // e.g. "II-2026"
  fecha_inicio: timestamp("fecha_inicio", { withTimezone: true }),
  fecha_fin: timestamp("fecha_fin", { withTimezone: true }),
  creada_en: timestamp("creada_en", { withTimezone: true }).notNull().defaultNow(),
});

export type Periodo = typeof periodos.$inferSelect;
export type NuevoPeriodo = typeof periodos.$inferInsert;
