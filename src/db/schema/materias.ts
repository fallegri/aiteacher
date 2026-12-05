import { pgTable, uuid, text, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { instituciones } from "./instituciones";
import { carreras } from "./carreras";
import { periodos } from "./periodos";

export const materias_modelo = pgEnum("materias_modelo", ["web", "grafico"]);

export const materias = pgTable("materias", {
  id: uuid("id").primaryKey().defaultRandom(),
  institucion_id: uuid("institucion_id").notNull().references(() => instituciones.id),
  carrera_id: uuid("carrera_id").references(() => carreras.id),
  periodo_id: uuid("periodo_id").references(() => periodos.id),
  nombre: text("nombre").notNull(),
  codigo_asignatura: text("codigo_asignatura"),
  modelo: materias_modelo("modelo").notNull().default("web"),
  codigo_inscripcion: text("codigo_inscripcion").notNull().unique(),
  umbral: integer("umbral").notNull().default(85),
  dominio_preview_permitido: text("dominio_preview_permitido"),
  creada_en: timestamp("creada_en", { withTimezone: true }).notNull().defaultNow(),
  actualizada_en: timestamp("actualizada_en", { withTimezone: true }).notNull().defaultNow(),
});

export type Materia = typeof materias.$inferSelect;
export type NuevaMateria = typeof materias.$inferInsert;
