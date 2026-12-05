# Avance de implementación

## Fase 6 — Paneles y auditoría del revisor ✅

**Estado:** completada

**Construido:**

*Schema (1 tabla nueva):*
- `auditoria_revisor` — acuerdo/discrepancia del docente contra la salida del LLM, con detalle

*Servicio (`panel.service.ts`):*
- `getPanelMateria` — grupos con puntaje actual, iteraciones, última revisión, compuertas pendientes, conteo de miembros
- `getTendenciaPorCriterio` — serie de niveles 1–4 por criterio a lo largo de las revisiones del grupo
- `getHeatmap` — grupos × dimensiones con nivel promedio
- `getPatrones` — criterios con nivel 1–2 en 3+ revisiones consecutivas del mismo grupo
- `seleccionarMuestraSemanal` — 5 % de las revisiones completadas de la última semana (mínimo 1)
- `getResumenAuditoria` — tasa de acuerdo semanal con alerta si cae bajo 70 %

*API routes:*
- `GET /api/materias/[id]/progreso` — panel completo (grupos, heatmap, patrones, resumen de auditoría) en una sola respuesta
- `POST /api/revisiones/[id]/auditoria` — el docente registra acuerdo o discrepancia con detalle

*Tests:* 14 casos: conteo de niveles consecutivos, umbral de alerta al 70 %, cálculo de muestra 5 %, agrupación criterio→dimensión para heatmap. Total del proyecto: 110 tests en 14 archivos.

**Pendiente (Fase 7):**
- Endurecimiento: pruebas de seguridad, SSRF, inyección de prompts, carga
- Entregas modelo `grafico` (archivos, Figma, Drive, foto, cuestionario de respuestas)
- Exportación CSV del estado de la materia
- Build de producción y despliegue a Vercel

---

## Fase 5 — Rúbricas ✅

**Estado:** completada

**Construido:**

*Servicio (`rubrica.service.ts`):*
- `rubricaContenidoSchema` — Zod completo: dimensiones, criterios con descriptores por nivel, cuestionario, compuertas, ejemplos ancla, bibliografía
- `validarPesos` — la regla del SPEC: suma de dimensiones = 100, criterios = peso de su dimensión
- `validarCuestionario` — modelo `grafico`: 3–10 preguntas, cada una vinculada a un criterio existente, `palabras_minimas >= 20` a nivel de schema, `palabras_maximas > palabras_minimas`
- `validarRubrica` — composición con short-circuit en errores de pesos
- `guardarBorrador` — crea nueva versión (borrador), la anterior publicada sigue activa
- `publicarRubrica` — re-valida el contenido antes de publicar, des-publica las demás versiones, registra auditoría
- `listarVersiones`, `getRubricaPublicada`, `getRubricaPorVersion`

*API routes:*
- `GET /api/materias/[id]/rubricas` — lista versiones o devuelve la publicada (`?publicada=true`)
- `POST /api/materias/[id]/rubricas` — guarda borrador con validación completa
- `POST /api/materias/[id]/rubricas/[version]/publicar` — publica una versión (solo docente de la materia, admin o super_admin)

*Autorización por rúbrica:*
- Verifica membresía de docente activo en ESA materia (no solo en la institución), o admin de la institución, o super_admin

*Tests:* 16 casos: pesos correctos e incorrectos, cuestionario válido e inválido, vínculo a criterios inexistentes, límites de 20/300 palabras, default de umbral 85, short-circuit documentado. Total del proyecto: 96 tests en 13 archivos.

**Pendiente (Fase 6):**
- Panel del docente: progreso de materia, heatmap de niveles, tendencia por criterio
- Auditoría del revisor (muestreo semanal 5 %, acuerdo/discrepancia)
- Entregas modelo `grafico` (archivos, Figma, cuestionario de respuestas)
- Exportación CSV/PDF

---

## Fase 4b — Configuración IA y GitHub real ✅

**Estado:** completada

**Construido:**

*Schema (2 tablas nuevas):*
- `configuracion_ia_usuario` — una por usuario (índice único), API Key cifrada AES-256-GCM, capacidades verificadas en JSONB
- `configuracion_ia_institucional` — una por institución, NIM de respaldo

*Servicio (`configuracion-ia.service.ts`):*
- `getConfigIaUsuario` — devuelve metadatos, NUNCA la API Key
- `upsertConfigIaUsuario` — verifica conectividad contra el proveedor real antes de persistir; si falla, no guarda
- `deleteConfigIaUsuario`, `verificarConfigIaUsuario` — borrado y re-verificación forzada
- `getConfigIaInstitucional`, `upsertConfigIaInstitucional` — solo admin; verifica contra NVIDIA
- `resolverConfigIaParaRevision` — la lógica de selección del SPEC: personal → institucional → null

*Pipeline actualizado (`revision.service.ts`):*
- El stub `obtenerConfigIa` fue reemplazado por `resolverConfigIaParaRevision(solicitanteId, grupoId)` real
- El solicitante se obtiene de `entregas.creada_por` → `membresias.usuario_id`
- `obtenerArchivosRepo` — implementación real con GitHub Contents API: árbol recursivo del SHA, filtro por extensión permitida (ts/tsx/js/jsx/css/html/json/md...), tope de 50 archivos y 30 KB por archivo, lotes paralelos de 10, soporte opcional de `GITHUB_READ_TOKEN` para repos privados

*API routes:*
- `GET/PUT/DELETE/POST /api/perfil/configuracion-ia` — gestión completa de la clave personal (la Key es solo-escritura, nunca sale del servidor)
- `GET/PUT /api/instituciones/[id]/configuracion-ia` — NIM institucional, solo admin

*Tests:* 7 casos nuevos de selección de config y seguridad de clave (la API Key no aparece en el JSON devuelto). Total del proyecto: 80 tests en 12 archivos.

**Pendiente (Fase 5):**
- Editor de rúbricas con validación de pesos y gestión de cuestionario (modelo grafico)
- Rutas de rúbricas
- Panel del docente: progreso, heatmap, auditoría del revisor
- Entregas modelo `grafico` (archivos, Figma, cuestionario)

---

## Fase 4 — Revisión (pipeline web) ✅

**Estado:** completada

**Construido:**

*Schema (2 tablas nuevas):*
- `rubricas` — versionada, inmutable al publicarse, JSONB con contenido
- `revisiones` — máquina de estados (en_cola → obteniendo → procesando → revisando → completado | fallido), registro de modelo, prompt version, puntaje total, resultado JSON
- `hallazgos` — origen (secretos/a11y/rendimiento/semántico), severidad, detalle, archivo y línea

*Tipos compartidos (`src/lib/revisor.types.ts`):*
- `RevisorSemantico` (interfaz), `SalidaRevisor`, `ContextoEntrega`, `ConfiguracionIA`, `CapacidadesModelo`, `HallazgoDeterminista`

*Adaptadores LLM (`src/lib/revisores/`):*
- `base.adapter.ts` — prompt de sistema socrático, construcción de mensaje de usuario, validación de salida con Zod, limpieza de fences markdown, estimación de tokens
- `anthropic.adapter.ts` — Claude (API Messages)
- `gemini.adapter.ts` — Gemini (generateContent)
- `openai-compat.adapter.ts` — Grok, NVIDIA NIM (personal e institucional), Ollama, LM Studio (todos via `/v1/chat/completions`)
- `factory.ts` — selección del adaptador por ID de proveedor

*Pipeline (`src/services/revision.service.ts`):*
- `ejecutarRevision()` — orquestador completo: carga revisión → config IA → rúbrica → verificación de capacidad de visión → resolución SHA → obtención de archivos → verificadores deterministas → LLM (con 1 reintento si falla la validación de esquema) → cálculo de puntaje contra umbral → persistencia
- `resolverShaGitHub()` — GitHub API (Commits, formato SHA)
- Máquina de estados con `avanzarEstado()` y `marcarFallido()`
- `obtenerIteracionAnterior()` — alimenta `patron_iteracion` para detectar criterios persistentes
- Stubs documentados para Fase 5: `obtenerArchivosRepo` (GitHub Contents API), `ejecutarVerificadoresWeb` (axe-core, Lighthouse, ESLint), `obtenerConfigIa` (tabla `configuracion_ia_usuario`)

*API routes:*
- `POST /api/entregas/[id]/revisiones` — encola revisión, respeta límite diario, devuelve 202 con estado en_cola
- `GET /api/revisiones/[id]` — resultado completo con hallazgos, autorizado a miembros, docente, admin
- `GET /api/revisiones/[id]/estado` — polling ligero para el front (cada 5 s)

*Tests:* 73 casos en 11 archivos, todos en verde. TSC sin errores.

**Pendiente (Fase 4b — relleno de stubs):**
- Tabla `configuracion_ia_usuario` + `configuracion_ia_institucional` y su flujo de selección
- GitHub Contents API real para obtener archivos del SHA
- Verificadores reales: axe-core sobre preview, Lighthouse, linter

---

## Fase 3 — Grupos y entregas web ✅

**Estado:** completada

**Construido:**

*Schema (4 tablas nuevas):*
- `grupos` — grupo mixto o propio, cliente real cifrado, jefe de grupo
- `grupo_miembros` — relación grupo ↔ membresía
- `entregas` — tipo formativa/final, modelo web/grafico, repo+preview, bloqueo
- `documentos` — archivos y enlaces adjuntos a una entrega
- `desbloqueos` — auditoría de desbloqueos con motivo obligatorio
- `revisiones_diarias` — contador diario para rate limit (máx. 5 revisiones/grupo/día)

*Servicios:*
- `grupo.service.ts` — crearGrupo (con cifrado de contacto), listarGrupos, getGrupo, getGrupoConContacto (descifra solo para autorizados), agregarMiembro, asignarJefe, listarMiembros, esMiembro, esJefe, getInstitucionDeGrupo
- `entrega.service.ts` — crearEntregaWeb, listarEntregas, getEntrega, bloquearEntrega, desbloquearEntrega, conteoRevisionesDiarias, incrementarRevisionDiaria, esPreviewPermitido, esRepoPermitido, resolverSha (stub para Fase 4)

*API routes:*
- `GET/POST /api/grupos` — listado y creación (docente/admin/super_admin de la institución)
- `GET/POST /api/grupos/[id]/miembros` — ver e incorporar miembros
- `PUT /api/grupos/[id]/jefe` — asignar jefe de grupo
- `GET/POST /api/entregas` — listado (miembros del grupo) y nueva entrega web
- `POST /api/entregas/[id]/bloqueo` — bloquear entrega final (solo jefe)
- `POST /api/entregas/[id]/desbloqueo` — desbloquear con motivo (docente/admin)

*Reglas de negocio implementadas:*
- Solo el jefe puede registrar entrega final → `esJefe()` verificado en la ruta
- Entrega final nace bloqueada (`bloqueada: true`)
- Máximo 5 revisiones formativas por grupo por día → `conteoRevisionesDiarias()`
- Preview debe ser HTTPS y estar en lista blanca de dominios
- Repositorio solo GitHub en MVP
- Contacto del cliente se cifra con AES-256-GCM y solo se descifra para roles autorizados

*Tests:* 54 casos en 10 archivos, todos en verde. TSC sin errores.

**Pendiente (Fase 4):**
- Cola de trabajos de revisión (web)
- Obtención de snapshot + escaneo de secretos
- Verificadores deterministas (axe-core, Lighthouse, linter)
- Adaptador de revisor LLM multi-proveedor
- Resolución real de SHA de commit via GitHub API

---

## Fase 2 — Multi-institución ✅

**Estado:** completada

**Construido:**

*Servicios:*
- `institucion.service.ts` — crearInstitucion, listarInstituciones, getInstitucion, suspenderInstitucion, crearCarrera, listarCarreras, crearPeriodo, listarPeriodos, crearMateria (con asignación automática del docente creador y generación de código de inscripción), listarMaterias, getMateria, materiaPertenece, regenerarCodigo

*Helpers:*
- `lib/session.ts` — requireAuth, getUserRoles, hasRoleInInstitucion, forbidden, notFound (elimina código repetido en rutas)

*API routes:*
- `GET/POST /api/instituciones` — solo super_admin
- `GET/DELETE /api/instituciones/[id]` — super_admin o admin de esa institución
- `GET/POST /api/instituciones/[id]/carreras` — super_admin o admin
- `GET/POST /api/instituciones/[id]/periodos` — super_admin o admin
- `GET/POST /api/materias` — super_admin, admin o docente de la institución
- `POST /api/materias/[id]/codigo-inscripcion` — docente de la materia (regenera código)

*Seed:*
- `src/db/seed.ts` — crea el super_admin desde variables de entorno; idempotente
- Scripts `db:seed` y `db:seed:local` en package.json

*Aislamiento verificado:*
- `aislamiento.test.ts` — 8 casos: acceso correcto, acceso cruzado bloqueado, super_admin sin restricción de institución, materia que no pertenece a la institución devuelve false
- El scope siempre se verifica en la capa de servicio, nunca solo en la interfaz

*Tests:* 30 casos en 7 archivos, todos en verde. TSC sin errores.

**Pendiente (Fase 3):**
- Grupos mixtos y propios
- Entregas modelo `web` (repo + preview + documentos)
- Jefe de grupo, bloqueos de entrega final, límite diario de revisiones

---

## Fase 1 — Identidad y roles ✅

**Estado:** completada

**Construido:**

*Schema (9 tablas):*
- `instituciones`, `carreras`, `periodos`, `materias` — estructura base multi-tenant
- `usuarios` — sin roles en la tabla, roles como membresías
- `membresias` — un registro por rol y contexto, con cadena de aprobación y conteo de solicitudes
- `sesiones` — token_hash SHA-256, expiración deslizante de 8 horas
- `verificaciones` — token de un solo uso para correo y reset de contraseña
- `auditoria` — solo inserción, registro de aprobaciones y rechazos

*Servicios:*
- `auth.service.ts` — hashToken, generateToken, hashPassword (bcrypt cost 12), verifyPassword, createEmailVerification, verifyEmailToken, createSession, validateSession (expiry sliding), revokeSession, suspendInactiveUsers
- `aprobacion.service.ts` — puedeAprobar (cadena super_admin→admin→docente→estudiante), aprobarMembresia, rechazarMembresia (motivo obligatorio)
- `inscripcion.service.ts` — generateCodigoInscripcion, validarCodigoInscripcion, puedeGenerarCodigo

*API routes:*
- `POST /api/auth/registro` — crea usuario + membresía pendiente + token de verificación
- `POST /api/auth/verificar-correo` — consume token de un solo uso
- `POST /api/auth/login` — verifica credenciales, estado y membresía activa; devuelve cookie HttpOnly
- `POST /api/auth/logout` — revoca sesión y limpia cookie
- `GET /api/aprobaciones/pendientes` — lista según rol y alcance del solicitante
- `POST /api/aprobaciones/[membresiaId]` — aprobar o rechazar con motivo

*Middleware:*
- `src/middleware.ts` — protege rutas `/api/aprobaciones`, `/api/grupos`, etc.; deja públicas las de auth

*Tests:* 19 casos en 5 archivos, todos en verde. TSC sin errores.

**Pendiente (Fase 2):**
- Multi-institución: endpoints CRUD de instituciones, carreras, periodos, materias
- Pruebas de aislamiento entre instituciones (el filtro por `institucion_id` existe en el schema, falta probarlo con una BD de test)
- Seed de super_admin

---

## Fase 0 — Base ✅

**Estado:** completada

**Construido:**
- Repositorio Next.js 16 con TypeScript, Tailwind y ESLint
- Drizzle ORM configurado con driver Neon (HTTP) para Vercel y `@neondatabase/serverless`
- Schema barrel `src/db/schema/index.ts` (vacío hasta Fase 1)
- Cliente de base de datos `src/db/client.ts`
- Validación de variables de entorno en `src/lib/env.ts` con Zod
- Cifrado AES-256-GCM en `src/lib/crypto.ts`
- Vitest configurado con jsdom y Testing Library
- Docker Compose con PostgreSQL 16 para desarrollo local
- `.env.example` con todas las variables requeridas
- `.env.local` y `.env.local.docker` gitignoreados
- Pruebas unitarias: `crypto.test.ts` (4 casos), `env.test.ts` (5 casos)

**Pendiente (Fase 1):**
- Tablas: `usuarios`, `membresias`, `sesiones`, `instituciones`, `carreras`, `periodos`
- Registro, verificación de correo, login, sesiones, aprobaciones
- Autorización por rol y aislamiento por institución

## Decisiones tomadas

| Decisión | Opción elegida | Motivo |
|---|---|---|
| ORM | Drizzle | Mejor soporte para edge/serverless con Neon |
| Testing | Vitest | Compatible con ESM y más rápido que Jest en este stack |
| Cifrado | AES-256-GCM | Autenticado, estándar, nativo en Node |
| Docker DB | PostgreSQL 16-alpine | Misma versión mayor que Neon |

## Decisiones pendientes

Ver `docs/decisiones-pendientes.md`
