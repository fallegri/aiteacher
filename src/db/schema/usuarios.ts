import { pgTable, uuid, text, boolean, timestamp, pgEnum } from "drizzle-orm/pg-core";

export const usuarios_estado = pgEnum("usuarios_estado", [
  "activo", "suspendido", "eliminado"
]);

export const usuarios = pgTable("usuarios", {
  id: uuid("id").primaryKey().defaultRandom(),
  correo: text("correo").notNull().unique(),
  nombre: text("nombre").notNull(),
  hash_contrasena: text("hash_contrasena").notNull(),
  correo_verificado: boolean("correo_verificado").notNull().default(false),
  estado: usuarios_estado("estado").notNull().default("activo"),
  ultima_actividad: timestamp("ultima_actividad", { withTimezone: true }),
  creada_en: timestamp("creada_en", { withTimezone: true }).notNull().defaultNow(),
  actualizada_en: timestamp("actualizada_en", { withTimezone: true }).notNull().defaultNow(),
});

export type Usuario = typeof usuarios.$inferSelect;
export type NuevoUsuario = typeof usuarios.$inferInsert;
