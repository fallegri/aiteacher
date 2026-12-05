import { pgTable, uuid, text, boolean, timestamp, pgEnum, integer } from "drizzle-orm/pg-core";
import { grupos } from "./grupos";
import { membresias } from "./membresias";

export const entregas_tipo = pgEnum("entregas_tipo", ["formativa", "final"]);
export const entregas_modelo = pgEnum("entregas_modelo", ["web", "grafico"]);

export const entregas = pgTable("entregas", {
  id: uuid("id").primaryKey().defaultRandom(),
  grupo_id: uuid("grupo_id").notNull().references(() => grupos.id),
  tipo: entregas_tipo("tipo").notNull().default("formativa"),
  modelo_proyecto: entregas_modelo("modelo_proyecto").notNull().default("web"),
  // Modelo web
  repo_url: text("repo_url"),
  ref_solicitada: text("ref_solicitada"),   // branch, tag, or commit
  sha_resuelto: text("sha_resuelto"),        // resolved commit SHA (locked)
  preview_url: text("preview_url"),
  // Control
  bloqueada: boolean("bloqueada").notNull().default(false),
  creada_por: uuid("creada_por").references(() => membresias.id),
  creada_en: timestamp("creada_en", { withTimezone: true }).notNull().defaultNow(),
  actualizada_en: timestamp("actualizada_en", { withTimezone: true }).notNull().defaultNow(),
});

export const documentos = pgTable("documentos", {
  id: uuid("id").primaryKey().defaultRandom(),
  entrega_id: uuid("entrega_id").notNull().references(() => entregas.id),
  tipo: text("tipo").notNull(),         // "pdf" | "docx" | "md" | "enlace"
  ruta_almacenamiento: text("ruta_almacenamiento"),
  url_enlace: text("url_enlace"),
  nombre_original: text("nombre_original"),
  hash_sha256: text("hash_sha256"),
  tamano: integer("tamano"),            // bytes
  origen: text("origen").notNull(),     // "archivo" | "enlace"
  creada_en: timestamp("creada_en", { withTimezone: true }).notNull().defaultNow(),
});

export const desbloqueos = pgTable("desbloqueos", {
  id: uuid("id").primaryKey().defaultRandom(),
  entrega_id: uuid("entrega_id").notNull().references(() => entregas.id),
  membresia_id: uuid("membresia_id").notNull().references(() => membresias.id),
  motivo: text("motivo").notNull(),
  creado_en: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
});

// Daily rate limit tracking for formative reviews
export const revisiones_diarias = pgTable("revisiones_diarias", {
  id: uuid("id").primaryKey().defaultRandom(),
  grupo_id: uuid("grupo_id").notNull().references(() => grupos.id),
  fecha: text("fecha").notNull(),       // "YYYY-MM-DD"
  conteo: integer("conteo").notNull().default(0),
});

export type Entrega = typeof entregas.$inferSelect;
export type NuevaEntrega = typeof entregas.$inferInsert;
export type Documento = typeof documentos.$inferSelect;
export type Desbloqueo = typeof desbloqueos.$inferSelect;
