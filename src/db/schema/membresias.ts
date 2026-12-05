import { pgTable, uuid, text, timestamp, pgEnum, integer } from "drizzle-orm/pg-core";
import { usuarios } from "./usuarios";
import { instituciones } from "./instituciones";

export const membresias_rol = pgEnum("membresias_rol", [
  "super_admin", "admin", "docente", "estudiante"
]);

export const membresias_estado = pgEnum("membresias_estado", [
  "pendiente_aprobacion", "activo", "rechazado", "suspendido"
]);

export const membresias = pgTable("membresias", {
  id: uuid("id").primaryKey().defaultRandom(),
  usuario_id: uuid("usuario_id").notNull().references(() => usuarios.id),
  institucion_id: uuid("institucion_id").references(() => instituciones.id),
  rol: membresias_rol("rol").notNull(),
  materia_id: uuid("materia_id"), // FK to materias — avoids circular import
  estado: membresias_estado("estado").notNull().default("pendiente_aprobacion"),
  aprobada_por: uuid("aprobada_por").references(() => usuarios.id),
  motivo_rechazo: text("motivo_rechazo"),
  solicitudes_count: integer("solicitudes_count").notNull().default(1),
  fecha_aprobacion: timestamp("fecha_aprobacion", { withTimezone: true }),
  creada_en: timestamp("creada_en", { withTimezone: true }).notNull().defaultNow(),
  actualizada_en: timestamp("actualizada_en", { withTimezone: true }).notNull().defaultNow(),
});

export type Membresia = typeof membresias.$inferSelect;
export type NuevaMembresia = typeof membresias.$inferInsert;
