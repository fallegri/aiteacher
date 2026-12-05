import { pgTable, uuid, text, integer, boolean, timestamp, pgEnum, jsonb, real } from "drizzle-orm/pg-core";
import { entregas } from "./entregas";

export const revisiones_estado = pgEnum("revisiones_estado", [
  "en_cola",
  "obteniendo",
  "procesando",
  "revisando",
  "completado",
  "fallido",
]);

export const revisiones = pgTable("revisiones", {
  id: uuid("id").primaryKey().defaultRandom(),
  entrega_id: uuid("entrega_id").notNull().references(() => entregas.id),
  // Snapshot info
  sha: text("sha"),                          // resolved commit SHA used for this review
  rubrica_version: integer("rubrica_version"),
  prompt_version: text("prompt_version"),
  modelo_ia: text("modelo_ia"),
  proveedor_ia: text("proveedor_ia"),
  // Status machine
  estado: revisiones_estado("estado").notNull().default("en_cola"),
  paso_actual: text("paso_actual"),
  error_codigo: text("error_codigo"),
  error_detalle: text("error_detalle"),
  reintentos: integer("reintentos").notNull().default(0),
  // Result
  puntaje_total: real("puntaje_total"),
  aprobada: boolean("aprobada"),
  resultado_json: jsonb("resultado_json"),
  // Timestamps
  iniciada_en: timestamp("iniciada_en", { withTimezone: true }),
  completada_en: timestamp("completada_en", { withTimezone: true }),
  creada_en: timestamp("creada_en", { withTimezone: true }).notNull().defaultNow(),
});

export const hallazgos = pgTable("hallazgos", {
  id: uuid("id").primaryKey().defaultRandom(),
  revision_id: uuid("revision_id").notNull().references(() => revisiones.id),
  origen: text("origen").notNull(), // "secretos" | "a11y" | "rendimiento" | "semantico"
  severidad: text("severidad").notNull(), // "critico" | "alto" | "medio" | "bajo"
  detalle: text("detalle").notNull(),
  archivo: text("archivo"),
  linea: integer("linea"),
  creado_en: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
});

export type Revision = typeof revisiones.$inferSelect;
export type NuevaRevision = typeof revisiones.$inferInsert;
export type Hallazgo = typeof hallazgos.$inferSelect;
