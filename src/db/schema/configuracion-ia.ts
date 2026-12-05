import { pgTable, uuid, text, timestamp, jsonb, uniqueIndex } from "drizzle-orm/pg-core";
import { usuarios } from "./usuarios";
import { instituciones } from "./instituciones";

export const configuracion_ia_usuario = pgTable(
  "configuracion_ia_usuario",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    usuario_id: uuid("usuario_id").notNull().references(() => usuarios.id),
    proveedor: text("proveedor").notNull(),
    modelo: text("modelo").notNull(),
    api_key_cifrada: text("api_key_cifrada").notNull(),
    endpoint_personalizado: text("endpoint_personalizado"),
    capacidades_verificadas: jsonb("capacidades_verificadas"),
    verificado_en: timestamp("verificado_en", { withTimezone: true }),
    creada_en: timestamp("creada_en", { withTimezone: true }).notNull().defaultNow(),
    actualizada_en: timestamp("actualizada_en", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("configuracion_ia_usuario_usuario_idx").on(t.usuario_id)]
);

export const configuracion_ia_institucional = pgTable(
  "configuracion_ia_institucional",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    institucion_id: uuid("institucion_id").notNull().references(() => instituciones.id),
    proveedor: text("proveedor").notNull().default("nvidia_nim_institucional"),
    modelo: text("modelo").notNull(),
    api_key_cifrada: text("api_key_cifrada").notNull(),
    capacidades_verificadas: jsonb("capacidades_verificadas"),
    verificado_en: timestamp("verificado_en", { withTimezone: true }),
    creada_por: uuid("creada_por").references(() => usuarios.id),
    creada_en: timestamp("creada_en", { withTimezone: true }).notNull().defaultNow(),
    actualizada_en: timestamp("actualizada_en", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("configuracion_ia_inst_idx").on(t.institucion_id)]
);

export type ConfiguracionIaUsuario = typeof configuracion_ia_usuario.$inferSelect;
export type ConfiguracionIaInstitucional = typeof configuracion_ia_institucional.$inferSelect;
