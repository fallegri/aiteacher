import { pgTable, uuid, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { materias } from "./materias";
import { membresias } from "./membresias";

export const grupos_tipo = pgEnum("grupos_tipo", ["mixto", "propio"]);

export const grupos = pgTable("grupos", {
  id: uuid("id").primaryKey().defaultRandom(),
  materia_id: uuid("materia_id").notNull().references(() => materias.id),
  nombre: text("nombre").notNull(),
  tipo: grupos_tipo("tipo").notNull().default("propio"),
  // Cliente real asociado
  cliente_nombre: text("cliente_nombre"),
  cliente_contacto_cifrado: text("cliente_contacto_cifrado"), // AES-256-GCM
  brief_academico: text("brief_academico"),
  // Jefe de grupo — membresía del integrante designado
  jefe_membresia_id: uuid("jefe_membresia_id").references(() => membresias.id),
  creada_en: timestamp("creada_en", { withTimezone: true }).notNull().defaultNow(),
  actualizada_en: timestamp("actualizada_en", { withTimezone: true }).notNull().defaultNow(),
});

export const grupo_miembros = pgTable("grupo_miembros", {
  id: uuid("id").primaryKey().defaultRandom(),
  grupo_id: uuid("grupo_id").notNull().references(() => grupos.id),
  membresia_id: uuid("membresia_id").notNull().references(() => membresias.id),
  unido_en: timestamp("unido_en", { withTimezone: true }).notNull().defaultNow(),
});

export type Grupo = typeof grupos.$inferSelect;
export type NuevoGrupo = typeof grupos.$inferInsert;
export type GrupoMiembro = typeof grupo_miembros.$inferSelect;
