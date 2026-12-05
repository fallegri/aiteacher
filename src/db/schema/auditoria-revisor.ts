import { pgTable, uuid, boolean, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { revisiones } from "./revisiones";
import { usuarios } from "./usuarios";

export const auditoria_revisor = pgTable("auditoria_revisor", {
  id: uuid("id").primaryKey().defaultRandom(),
  revision_id: uuid("revision_id").notNull().references(() => revisiones.id),
  revisada_por: uuid("revisada_por").references(() => usuarios.id),
  acuerdo: boolean("acuerdo").notNull(),
  discrepancia_detalle: text("discrepancia_detalle"),
  creada_en: timestamp("creada_en", { withTimezone: true }).notNull().defaultNow(),
});

export type AuditoriaRevisor = typeof auditoria_revisor.$inferSelect;
export type NuevaAuditoriaRevisor = typeof auditoria_revisor.$inferInsert;
