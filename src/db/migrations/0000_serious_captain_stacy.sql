CREATE TYPE "public"."instituciones_estado" AS ENUM('pendiente', 'activa', 'suspendida');--> statement-breakpoint
CREATE TYPE "public"."usuarios_estado" AS ENUM('activo', 'suspendido', 'eliminado');--> statement-breakpoint
CREATE TYPE "public"."membresias_estado" AS ENUM('pendiente_aprobacion', 'activo', 'rechazado', 'suspendido');--> statement-breakpoint
CREATE TYPE "public"."membresias_rol" AS ENUM('super_admin', 'admin', 'docente', 'estudiante');--> statement-breakpoint
CREATE TYPE "public"."verificaciones_tipo" AS ENUM('correo', 'reset_contrasena');--> statement-breakpoint
CREATE TYPE "public"."materias_modelo" AS ENUM('web', 'grafico');--> statement-breakpoint
CREATE TYPE "public"."grupos_tipo" AS ENUM('mixto', 'propio');--> statement-breakpoint
CREATE TYPE "public"."entregas_modelo" AS ENUM('web', 'grafico');--> statement-breakpoint
CREATE TYPE "public"."entregas_tipo" AS ENUM('formativa', 'final');--> statement-breakpoint
CREATE TYPE "public"."revisiones_estado" AS ENUM('en_cola', 'obteniendo', 'procesando', 'revisando', 'completado', 'fallido');--> statement-breakpoint
CREATE TABLE "instituciones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"estado" "instituciones_estado" DEFAULT 'pendiente' NOT NULL,
	"creada_por" uuid,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizada_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "carreras" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institucion_id" uuid NOT NULL,
	"nombre" text NOT NULL,
	"codigo" text NOT NULL,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "usuarios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"correo" text NOT NULL,
	"nombre" text NOT NULL,
	"hash_contrasena" text NOT NULL,
	"correo_verificado" boolean DEFAULT false NOT NULL,
	"estado" "usuarios_estado" DEFAULT 'activo' NOT NULL,
	"ultima_actividad" timestamp with time zone,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizada_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "usuarios_correo_unique" UNIQUE("correo")
);
--> statement-breakpoint
CREATE TABLE "membresias" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"institucion_id" uuid,
	"rol" "membresias_rol" NOT NULL,
	"materia_id" uuid,
	"estado" "membresias_estado" DEFAULT 'pendiente_aprobacion' NOT NULL,
	"aprobada_por" uuid,
	"motivo_rechazo" text,
	"solicitudes_count" integer DEFAULT 1 NOT NULL,
	"fecha_aprobacion" timestamp with time zone,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizada_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sesiones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expira_en" timestamp with time zone NOT NULL,
	"revocada" boolean DEFAULT false NOT NULL,
	"ip" text,
	"user_agent" text,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	"ultima_actividad" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sesiones_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "verificaciones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"tipo" "verificaciones_tipo" NOT NULL,
	"token_hash" text NOT NULL,
	"expira_en" timestamp with time zone NOT NULL,
	"usado" boolean DEFAULT false NOT NULL,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "verificaciones_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "periodos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institucion_id" uuid NOT NULL,
	"codigo" text NOT NULL,
	"fecha_inicio" timestamp with time zone,
	"fecha_fin" timestamp with time zone,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "materias" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institucion_id" uuid NOT NULL,
	"carrera_id" uuid,
	"periodo_id" uuid,
	"nombre" text NOT NULL,
	"codigo_asignatura" text,
	"modelo" "materias_modelo" DEFAULT 'web' NOT NULL,
	"codigo_inscripcion" text NOT NULL,
	"umbral" integer DEFAULT 85 NOT NULL,
	"dominio_preview_permitido" text,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizada_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "materias_codigo_inscripcion_unique" UNIQUE("codigo_inscripcion")
);
--> statement-breakpoint
CREATE TABLE "grupo_miembros" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"grupo_id" uuid NOT NULL,
	"membresia_id" uuid NOT NULL,
	"unido_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "grupos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"materia_id" uuid NOT NULL,
	"nombre" text NOT NULL,
	"tipo" "grupos_tipo" DEFAULT 'propio' NOT NULL,
	"cliente_nombre" text,
	"cliente_contacto_cifrado" text,
	"brief_academico" text,
	"jefe_membresia_id" uuid,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizada_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "desbloqueos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entrega_id" uuid NOT NULL,
	"membresia_id" uuid NOT NULL,
	"motivo" text NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "documentos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entrega_id" uuid NOT NULL,
	"tipo" text NOT NULL,
	"ruta_almacenamiento" text,
	"url_enlace" text,
	"nombre_original" text,
	"hash_sha256" text,
	"tamano" integer,
	"origen" text NOT NULL,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "entregas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"grupo_id" uuid NOT NULL,
	"tipo" "entregas_tipo" DEFAULT 'formativa' NOT NULL,
	"modelo_proyecto" "entregas_modelo" DEFAULT 'web' NOT NULL,
	"repo_url" text,
	"ref_solicitada" text,
	"sha_resuelto" text,
	"preview_url" text,
	"bloqueada" boolean DEFAULT false NOT NULL,
	"creada_por" uuid,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizada_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "revisiones_diarias" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"grupo_id" uuid NOT NULL,
	"fecha" text NOT NULL,
	"conteo" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rubricas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"materia_id" uuid NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"contenido_json" jsonb NOT NULL,
	"publicada" boolean DEFAULT false NOT NULL,
	"creada_por" uuid,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizada_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hallazgos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"revision_id" uuid NOT NULL,
	"origen" text NOT NULL,
	"severidad" text NOT NULL,
	"detalle" text NOT NULL,
	"archivo" text,
	"linea" integer,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "revisiones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entrega_id" uuid NOT NULL,
	"sha" text,
	"rubrica_version" integer,
	"prompt_version" text,
	"modelo_ia" text,
	"proveedor_ia" text,
	"estado" "revisiones_estado" DEFAULT 'en_cola' NOT NULL,
	"paso_actual" text,
	"error_codigo" text,
	"error_detalle" text,
	"reintentos" integer DEFAULT 0 NOT NULL,
	"puntaje_total" real,
	"aprobada" boolean,
	"resultado_json" jsonb,
	"iniciada_en" timestamp with time zone,
	"completada_en" timestamp with time zone,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "configuracion_ia_institucional" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institucion_id" uuid NOT NULL,
	"proveedor" text DEFAULT 'nvidia_nim_institucional' NOT NULL,
	"modelo" text NOT NULL,
	"api_key_cifrada" text NOT NULL,
	"capacidades_verificadas" jsonb,
	"verificado_en" timestamp with time zone,
	"creada_por" uuid,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizada_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "configuracion_ia_usuario" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"proveedor" text NOT NULL,
	"modelo" text NOT NULL,
	"api_key_cifrada" text NOT NULL,
	"endpoint_personalizado" text,
	"capacidades_verificadas" jsonb,
	"verificado_en" timestamp with time zone,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizada_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auditoria_revisor" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"revision_id" uuid NOT NULL,
	"revisada_por" uuid,
	"acuerdo" boolean NOT NULL,
	"discrepancia_detalle" text,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auditoria" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" uuid,
	"institucion_id" uuid,
	"accion" text NOT NULL,
	"entidad" text NOT NULL,
	"entidad_id" uuid,
	"datos" jsonb,
	"ip" text,
	"creada_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "carreras" ADD CONSTRAINT "carreras_institucion_id_instituciones_id_fk" FOREIGN KEY ("institucion_id") REFERENCES "public"."instituciones"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "membresias" ADD CONSTRAINT "membresias_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "membresias" ADD CONSTRAINT "membresias_institucion_id_instituciones_id_fk" FOREIGN KEY ("institucion_id") REFERENCES "public"."instituciones"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "membresias" ADD CONSTRAINT "membresias_aprobada_por_usuarios_id_fk" FOREIGN KEY ("aprobada_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sesiones" ADD CONSTRAINT "sesiones_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verificaciones" ADD CONSTRAINT "verificaciones_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "periodos" ADD CONSTRAINT "periodos_institucion_id_instituciones_id_fk" FOREIGN KEY ("institucion_id") REFERENCES "public"."instituciones"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "materias" ADD CONSTRAINT "materias_institucion_id_instituciones_id_fk" FOREIGN KEY ("institucion_id") REFERENCES "public"."instituciones"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "materias" ADD CONSTRAINT "materias_carrera_id_carreras_id_fk" FOREIGN KEY ("carrera_id") REFERENCES "public"."carreras"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "materias" ADD CONSTRAINT "materias_periodo_id_periodos_id_fk" FOREIGN KEY ("periodo_id") REFERENCES "public"."periodos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grupo_miembros" ADD CONSTRAINT "grupo_miembros_grupo_id_grupos_id_fk" FOREIGN KEY ("grupo_id") REFERENCES "public"."grupos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grupo_miembros" ADD CONSTRAINT "grupo_miembros_membresia_id_membresias_id_fk" FOREIGN KEY ("membresia_id") REFERENCES "public"."membresias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grupos" ADD CONSTRAINT "grupos_materia_id_materias_id_fk" FOREIGN KEY ("materia_id") REFERENCES "public"."materias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grupos" ADD CONSTRAINT "grupos_jefe_membresia_id_membresias_id_fk" FOREIGN KEY ("jefe_membresia_id") REFERENCES "public"."membresias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "desbloqueos" ADD CONSTRAINT "desbloqueos_entrega_id_entregas_id_fk" FOREIGN KEY ("entrega_id") REFERENCES "public"."entregas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "desbloqueos" ADD CONSTRAINT "desbloqueos_membresia_id_membresias_id_fk" FOREIGN KEY ("membresia_id") REFERENCES "public"."membresias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documentos" ADD CONSTRAINT "documentos_entrega_id_entregas_id_fk" FOREIGN KEY ("entrega_id") REFERENCES "public"."entregas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entregas" ADD CONSTRAINT "entregas_grupo_id_grupos_id_fk" FOREIGN KEY ("grupo_id") REFERENCES "public"."grupos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entregas" ADD CONSTRAINT "entregas_creada_por_membresias_id_fk" FOREIGN KEY ("creada_por") REFERENCES "public"."membresias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revisiones_diarias" ADD CONSTRAINT "revisiones_diarias_grupo_id_grupos_id_fk" FOREIGN KEY ("grupo_id") REFERENCES "public"."grupos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rubricas" ADD CONSTRAINT "rubricas_materia_id_materias_id_fk" FOREIGN KEY ("materia_id") REFERENCES "public"."materias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rubricas" ADD CONSTRAINT "rubricas_creada_por_usuarios_id_fk" FOREIGN KEY ("creada_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hallazgos" ADD CONSTRAINT "hallazgos_revision_id_revisiones_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."revisiones"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revisiones" ADD CONSTRAINT "revisiones_entrega_id_entregas_id_fk" FOREIGN KEY ("entrega_id") REFERENCES "public"."entregas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "configuracion_ia_institucional" ADD CONSTRAINT "configuracion_ia_institucional_institucion_id_instituciones_id_fk" FOREIGN KEY ("institucion_id") REFERENCES "public"."instituciones"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "configuracion_ia_institucional" ADD CONSTRAINT "configuracion_ia_institucional_creada_por_usuarios_id_fk" FOREIGN KEY ("creada_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "configuracion_ia_usuario" ADD CONSTRAINT "configuracion_ia_usuario_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auditoria_revisor" ADD CONSTRAINT "auditoria_revisor_revision_id_revisiones_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."revisiones"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auditoria_revisor" ADD CONSTRAINT "auditoria_revisor_revisada_por_usuarios_id_fk" FOREIGN KEY ("revisada_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "configuracion_ia_inst_idx" ON "configuracion_ia_institucional" USING btree ("institucion_id");--> statement-breakpoint
CREATE UNIQUE INDEX "configuracion_ia_usuario_usuario_idx" ON "configuracion_ia_usuario" USING btree ("usuario_id");