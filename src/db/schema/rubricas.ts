import { pgTable, uuid, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { materias } from "./materias";
import { usuarios } from "./usuarios";

export const rubricas = pgTable("rubricas", {
  id: uuid("id").primaryKey().defaultRandom(),
  materia_id: uuid("materia_id").notNull().references(() => materias.id),
  version: integer("version").notNull().default(1),
  contenido_json: jsonb("contenido_json").notNull(),
  publicada: boolean("publicada").notNull().default(false),
  creada_por: uuid("creada_por").references(() => usuarios.id),
  creada_en: timestamp("creada_en", { withTimezone: true }).notNull().defaultNow(),
  actualizada_en: timestamp("actualizada_en", { withTimezone: true }).notNull().defaultNow(),
});

export type Rubrica = typeof rubricas.$inferSelect;
export type NuevaRubrica = typeof rubricas.$inferInsert;
