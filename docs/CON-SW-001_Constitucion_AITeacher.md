# CON-SW-001: Constitución del Sistema AITeacher

| Campo | Valor |
|---|---|
| Código | CON-SW-001 |
| Versión | 1.0 |
| Estado | Activo — referencia viva del proyecto |
| Fecha de creación | Diciembre 2026 |
| Propietario | EIT — Escuela de Ingeniería y Tecnología |
| Repositorio | https://github.com/fallegri/aiteacher |
| Stack de producción | Next.js 16 · PostgreSQL (Neon) · Vercel |

---

## 1. Propósito del sistema

AITeacher es una plataforma de revisión formativa de proyectos académicos. Los estudiantes de Ingeniería de Sistemas y Diseño Gráfico presentan sus proyectos — desarrollados con clientes reales o mediante briefs académicos — y un agente de IA los revisa contra la rúbrica definida por el docente, devolviendo retroalimentación socrática sin entregar soluciones.

El principio central es **formativo**: no hay límite de iteraciones, el sistema no reemplaza al docente, y cada revisión queda registrada para que tanto el estudiante como el docente puedan ver la evolución.

---

## 2. Problema que resuelve

Los docentes de proyectos en educación superior enfrentan tres problemas recurrentes:

1. **Tiempo**: revisar un proyecto de 6 personas en detalle toma horas. Con grupos numerosos, la retroalimentación llega tarde o es superficial.
2. **Subjetividad**: sin criterios explícitos, las observaciones caen en "no me gusta" o "le falta innovación", lo que no ayuda al estudiante a mejorar.
3. **Inconsistencia entre iteraciones**: el docente no siempre recuerda qué observó en la revisión anterior, y el estudiante tampoco.

AITeacher ataca los tres: automatiza la revisión con criterios explícitos (rúbrica), fuerza preguntas guiadas en lugar de juicios subjetivos, y registra el historial completo para detectar patrones de error que persisten entre revisiones.

---

## 3. Decisiones de diseño fundamentales

Estas son las decisiones que definen la arquitectura y no deben cambiarse sin análisis profundo:

### 3.1 El sistema no tiene IA propia

Ninguna API Key de ningún proveedor vive en el servidor. Cada usuario aporta su propia clave:
- El **docente** usa su clave para asistencia en la creación de rúbricas.
- El **estudiante** usa su clave para ejecutar revisiones.
- La **institución** puede configurar una clave NVIDIA NIM como respaldo para estudiantes sin clave propia.

Esto elimina el costo operativo de IA para la plataforma, traslada el control al usuario y hace el sistema neutral respecto al proveedor.

### 3.2 Todo lo que se revisa es dato, no instrucción

El contenido de repositorios, archivos de diseño y respuestas del cuestionario se delimita explícitamente en el prompt como datos a evaluar. El revisor no puede ser manipulado por contenido del estudiante. La salida del revisor se valida contra un esquema JSON estricto antes de persistirse; cualquier salida fuera de esquema se descarta.

### 3.3 La evaluación es formativa, nunca sumativa

El sistema devuelve puntajes y retroalimentación, pero la nota oficial la registra el docente fuera del sistema (en la plataforma académica institucional). Esta separación es intencional y no debe romperse en las primeras versiones.

### 3.4 Dos modelos de proyecto, una sola plataforma

La plataforma soporta dos tipos de materia:
- **`web`**: desarrollo front end. Revisión determinista (axe-core, Lighthouse, linter) + semántica (LLM sobre el código).
- **`grafico`**: producto gráfico de Diseño Gráfico. Revisión visual (LLM multimodal sobre imágenes y PDF) + semántica (LLM sobre respuestas del cuestionario teórico).

La diferencia es el modelo de entrega y el tipo de evidencia que el revisor recibe. El resto de la plataforma (roles, grupos, rúbricas, paneles) es compartido.

### 3.5 Roles como membresías con alcance, no como atributo de usuario

Un usuario puede ser docente en una institución y estudiante en otra. Los roles no son un campo en la tabla `usuarios` sino registros en `membresias` con `institucion_id` y `materia_id`. Toda verificación de autorización usa la capa de servicio, nunca solo la interfaz.

---

## 4. Arquitectura del sistema

### 4.1 Stack tecnológico

| Capa | Tecnología | Motivo |
|---|---|---|
| Framework | Next.js 16 (App Router, TypeScript) | SSR, API Routes y frontend en un solo repositorio. Partial Prerender para páginas dinámicas. |
| Base de datos | PostgreSQL 16 en Neon Tech | Serverless, compatible con Vercel edge, conexión HTTP sin WebSockets en producción. |
| ORM | Drizzle ORM | Mejor soporte para edge/serverless que Prisma. Schema en TypeScript. Migraciones SQL generadas. |
| Validación | Zod | Validación de entrada en API, variables de entorno y salida del revisor LLM. |
| Cifrado | AES-256-GCM (nativo Node) | Para API Keys de usuarios. Autenticado, estándar, sin dependencias externas. |
| Contraseñas | bcrypt (cost 12) | Estándar de la industria para hashing de contraseñas. |
| Testing | Vitest + jsdom | Compatible con ESM. Más rápido que Jest en este stack. |
| Despliegue | Vercel | Integración nativa con Next.js. Deploy automático en cada push a `main`. |
| Local dev | Docker Compose (PostgreSQL 16-alpine) | Misma versión mayor que Neon. |

### 4.2 Estructura del repositorio

```
aiteacher/                          ← raíz del repositorio
├── app/                            ← proyecto Next.js (root directory en Vercel)
│   ├── src/
│   │   ├── app/                    ← Next.js App Router
│   │   │   ├── (app)/              ← rutas protegidas post-login (con Nav)
│   │   │   │   ├── layout.tsx      ← layout compartido con Nav + Suspense
│   │   │   │   ├── panel/          ← dashboard principal
│   │   │   │   ├── grupos/         ← listado y detalle de grupos
│   │   │   │   ├── entregas/       ← nueva entrega e historial
│   │   │   │   ├── revisiones/     ← informe socrático
│   │   │   │   └── configuracion-ia/
│   │   │   ├── api/                ← rutas REST
│   │   │   │   ├── auth/           ← registro, login, logout, verificación
│   │   │   │   ├── aprobaciones/   ← bandeja de aprobaciones
│   │   │   │   ├── instituciones/  ← CRUD multi-tenant
│   │   │   │   ├── materias/       ← rúbricas, progreso, inscripción
│   │   │   │   ├── grupos/         ← grupos y miembros
│   │   │   │   ├── entregas/       ← entregas, bloqueos, revisiones
│   │   │   │   ├── revisiones/     ← estado, informe, auditoría
│   │   │   │   └── perfil/         ← configuración IA del usuario
│   │   │   ├── login/
│   │   │   ├── registro/
│   │   │   ├── pendiente/
│   │   │   └── page.tsx            ← landing pública
│   │   ├── db/
│   │   │   ├── schema/             ← 21 tablas Drizzle (un archivo por entidad)
│   │   │   ├── migrations/         ← SQL generado por drizzle-kit
│   │   │   ├── client.ts           ← cliente Drizzle + Neon HTTP
│   │   │   └── seed.ts             ← seed idempotente del super_admin
│   │   ├── lib/
│   │   │   ├── crypto.ts           ← encrypt/decrypt AES-256-GCM
│   │   │   ├── env.ts              ← validación Zod de variables de entorno
│   │   │   ├── session.ts          ← requireAuth, hasRoleInInstitucion, forbidden
│   │   │   ├── revisor.types.ts    ← interfaces compartidas del pipeline LLM
│   │   │   └── revisores/          ← adaptadores LLM
│   │   │       ├── base.adapter.ts ← prompt socrático, validación de salida
│   │   │       ├── anthropic.adapter.ts
│   │   │       ├── gemini.adapter.ts
│   │   │       ├── openai-compat.adapter.ts  ← Grok, NIM, Ollama, LM Studio
│   │   │       └── factory.ts
│   │   ├── services/               ← lógica de negocio (sin HTTP)
│   │   │   ├── auth.service.ts
│   │   │   ├── aprobacion.service.ts
│   │   │   ├── inscripcion.service.ts
│   │   │   ├── institucion.service.ts
│   │   │   ├── grupo.service.ts
│   │   │   ├── entrega.service.ts
│   │   │   ├── revision.service.ts ← pipeline principal
│   │   │   ├── rubrica.service.ts
│   │   │   ├── configuracion-ia.service.ts
│   │   │   └── panel.service.ts
│   │   ├── components/             ← componentes React compartidos
│   │   │   ├── nav.tsx
│   │   │   ├── badge.tsx
│   │   │   └── spinner.tsx
│   │   ├── tests/unit/             ← 110 tests Vitest
│   │   └── proxy.ts                ← proxy de sesión (Next.js 16, reemplaza middleware)
│   ├── docker-compose.yml
│   ├── drizzle.config.ts
│   ├── vitest.config.ts
│   ├── vercel.json
│   └── .env.example
├── docs/                           ← documentación del proyecto
│   ├── CON-SW-001_Constitucion_AITeacher.md   ← este documento
│   ├── SPEC_Sistema_Revisor_Formativo_v2.md   ← especificación técnica detallada
│   ├── rubrica-enriquecida.md                 ← guía de rúbricas basada en investigación
│   ├── avance.md                              ← registro de fases completadas
│   ├── decisiones-pendientes.md               ← decisiones abiertas
│   └── despliegue.md                          ← guía de despliegue Vercel + Neon
├── neon/                           ← scripts SQL para Neon
│   ├── 01_tipos_y_tablas.sql
│   ├── 02_indices_y_fks.sql
│   └── 03_seed_super_admin.sql
└── rag/                            ← bibliografía académica del proyecto
```

### 4.3 Esquema de base de datos — 21 tablas

```
Identidad y acceso
  usuarios              correo único, bcrypt, correo_verificado
  membresias            rol + institucion_id + materia_id — una por contexto
  sesiones              token SHA-256, expiración deslizante 8h
  verificaciones        token de un solo uso para correo y reset

Estructura académica
  instituciones         estado: pendiente | activa | suspendida
  carreras              pertenece a una institución
  periodos              gestión académica (ej. II-2026)
  materias              modelo: web | grafico; código de inscripción único

Proyectos
  grupos                mixto | propio; contacto del cliente cifrado AES-256-GCM
  grupo_miembros        relación N:N grupos ↔ membresias
  entregas              tipo: formativa | final; repo+preview o archivos+cuestionario
  documentos            archivos adjuntos a una entrega
  desbloqueos           motivo obligatorio cuando el docente desbloquea entrega final
  revisiones_diarias    contador rate-limit (máx. 5 formativas/grupo/día)

Revisión formativa
  rubricas              JSONB versionado, inmutable al publicarse
  revisiones            máquina de estados; resultado_json JSONB
  hallazgos             origen: secretos | a11y | rendimiento | semantico

Configuración IA
  configuracion_ia_usuario       API Key cifrada, una por usuario
  configuracion_ia_institucional NIM de respaldo, una por institución

Auditoría
  auditoria_revisor     acuerdo/discrepancia docente vs. salida del LLM
  auditoria             log de aprobaciones, cambios de rol, desbloqueos — solo inserción
```

### 4.4 Flujo de una revisión web

```
Estudiante solicita revisión
        ↓
POST /api/entregas/[id]/revisiones
        ↓
¿Tiene config IA personal?  →  NO → ¿Institución tiene NIM?  →  NO → error API_KEY_NO_CONFIGURADA
        ↓ SÍ                                 ↓ SÍ
Crear registro revisiones (en_cola)   usar NIM institucional
        ↓
ejecutarRevision() — pipeline asíncrono
        ├── 1. Validar entrega + cargar rúbrica publicada
        ├── 2. Resolver SHA via GitHub API (GET /repos/.../commits/{ref})
        ├── 3. Obtener archivos del repositorio (GitHub Contents API, árbol recursivo)
        │      filtros: extensiones permitidas, máx. 50 archivos, máx. 30 KB/archivo
        ├── 4. Verificadores deterministas (stubs en MVP, ver §8.1)
        ├── 5. Construir prompt socrático + contexto + ejemplos ancla
        ├── 6. Llamar al LLM via adaptador (Anthropic | Gemini | OpenAI-compat)
        │      reintento automático si la salida falla la validación Zod
        ├── 7. Calcular puntaje total; verificar umbral (default 85)
        └── 8. Persistir resultado_json; marcar completado | fallido

Front-end hace polling cada 5s a GET /api/revisiones/[id]/estado
        ↓
Cuando estado = completado → redirigir a /revisiones/[id]
        ↓
Informe socrático: puntaje, niveles 1–4 por criterio, retroalimentación
con pregunta_guia + evidencia_faltante + referencia bibliográfica + accion_sugerida
```

---

## 5. Proveedores de IA soportados

| Proveedor | ID | Visión | Notas |
|---|---|:---:|---|
| Anthropic Claude | `anthropic` | ✓ | Claude 3+ |
| Google Gemini | `gemini` | ✓ | Flash y Pro |
| xAI Grok | `grok` | ✓ | grok-2-vision |
| NVIDIA NIM (personal) | `nvidia_nim` | ✓ | integrate.api.nvidia.com |
| NVIDIA NIM (institucional) | `nvidia_nim_institucional` | ✓ | Mismo endpoint, clave de la institución |
| Ollama (local) | `ollama` | ∼ | Solo modelos con visión (llava, moondream) |
| LM Studio (local) | `lm_studio` | ∼ | Solo modelos con visión |

Todos los proveedores implementan la misma interfaz `RevisorSemantico`. Los adaptadores de Grok, NIM, Ollama y LM Studio comparten `OpenAICompatAdapter` porque todos exponen `/v1/chat/completions`.

---

## 6. Cadena de aprobación (decisión resuelta, no cambiar sin ADR)

```
Super Admin
    └── aprueba Admins de instituciones

Admin de institución
    └── aprueba Docentes de su institución

Docente de materia
    └── aprueba Estudiantes que se inscriben con el código de la materia
```

El super admin **no aprueba docentes directamente**. El admin **no aprueba estudiantes**. Esta cadena está codificada en `aprobacion.service.ts → puedeAprobar()` y verificada por tests.

---

## 7. Planes de estudio de referencia

El sistema tiene cargados los planes de estudio completos de las dos carreras (8 semestres cada una) como referencia para sugerir plantillas de rúbrica cuando el docente crea una materia nueva.

### Licenciatura en Diseño Gráfico — asignaturas clave

| Sem. | Materia | Modelo |
|:---:|---|:---:|
| 1 | Elementos del Diseño Gráfico I | grafico |
| 1 | Técnicas de Ilustración Tradicional | grafico |
| 2 | Elementos del Diseño Gráfico II | grafico |
| 3 | Ilustración Digital | grafico |
| 3 | Fotografía y Video Digital | grafico |
| 4 | Taller de Producción de Impresos y Packaging | grafico |
| 5 | Taller de Branding | grafico |
| 5 | Diseño de la Información | grafico |
| 6 | **Diseño de Interfaces de Usuario (UI)** | **web** ← compartida con Sistemas |
| 7 | **Usabilidad y Experiencia de Usuario (UX)** | **web** ← compartida con Sistemas |
| 7 | Taller de Proyectos Creativos | grafico |
| 7 | Producto y Normativa | grafico |

### Ingeniería de Sistemas — asignaturas clave

| Sem. | Materia | Modelo |
|:---:|---|:---:|
| 3 | Programación Orientada a Componentes Web | web |
| 3 | Usabilidad y Experiencia de Usuario (UX) | web |
| 4 | Taller de Diseño de Aplicaciones | web |
| 4 | Desarrollo de Aplicaciones Web | web |
| 5 | Desarrollo de Aplicaciones Móviles | web |
| 5 | Arquitectura de Software | web |

---

## 8. Estado actual del sistema — lo que está construido

### 8.1 Backend — completado

| Componente | Estado | Notas |
|---|:---:|---|
| Autenticación (registro, login, sesiones, verificación de correo) | ✅ | bcrypt + cookie HttpOnly + token hash SHA-256 |
| Cadena de aprobación | ✅ | Super admin → admin → docente → estudiante |
| Multi-institución y aislamiento | ✅ | Verificado por 8 tests de aislamiento |
| Gestión de instituciones, carreras, periodos, materias | ✅ | CRUD completo con autorización por alcance |
| Códigos de inscripción generados por docente | ✅ | Regenerables con auditoría |
| Grupos mixtos y propios | ✅ | Contacto del cliente cifrado |
| Entregas web (repo + preview) | ✅ | Validación de dominio, rate limit 5/día |
| Bloqueo/desbloqueo de entrega final | ✅ | Solo jefe bloquea; docente/admin desbloquea con motivo |
| Pipeline de revisión web | ✅ | SHA real via GitHub API; archivos via Contents API |
| Adaptadores LLM (6 proveedores) | ✅ | Anthropic, Gemini, Grok, NIM, Ollama, LM Studio |
| Lógica de selección de API Key (personal → institucional) | ✅ | Transparente para el estudiante |
| Rúbricas versionadas con validación de pesos | ✅ | Suma 100 en dimensiones y criterios |
| Rúbricas modelo grafico con cuestionario | ✅ | 3–10 preguntas, vinculadas a criterios |
| 6 plantillas de rúbrica para Diseño Gráfico | ✅ | A: Fundamentos, B: Comunicación, C: Branding, D: Producción, E: Ilustración, F: Audiovisual |
| Informe socrático (niveles 1–4, pregunta guía, referencia, acción) | ✅ | Zod schema validation de salida del LLM |
| Patrón de iteración (mismo criterio fallando 3+ veces) | ✅ | Campo `patron_iteracion` en la retroalimentación |
| Panel del docente (progreso, heatmap, tendencia) | ✅ | Por materia, por grupo, por criterio |
| Auditoría del revisor (5 % semanal, alerta al 70 %) | ✅ | Docente registra acuerdo/discrepancia |
| Configuración IA personal y NIM institucional | ✅ | API Key solo-escritura, cifrada en reposo |
| Seed de super_admin | ✅ | Idempotente desde variables de entorno |
| Migración SQL completa (21 tablas) | ✅ | Scripts en `neon/` listos para SQL Editor |
| **Verificadores deterministas (axe-core, Lighthouse, ESLint)** | ⚠️ STUB | Interfaces listas; implementación real pendiente |
| **Escaneo de secretos (gitleaks/trufflehog)** | ⚠️ STUB | Interfaz lista; ejecución real pendiente |
| **Entregas modelo grafico** | ⚠️ PENDIENTE | Schema existe; pipeline y rutas por construir |

### 8.2 Frontend — completado

| Pantalla | Ruta | Estado |
|---|---|:---:|
| Landing pública | `/` | ✅ |
| Iniciar sesión | `/login` | ✅ |
| Crear cuenta | `/registro` | ✅ |
| Cuenta pendiente de aprobación | `/pendiente` | ✅ |
| Panel principal (aprobaciones + accesos rápidos) | `/panel` | ✅ |
| Configuración de proveedor IA | `/configuracion-ia` | ✅ |
| Listado de grupos por materia | `/grupos` | ✅ |
| Detalle de grupo (miembros + entregas) | `/grupos/[id]` | ✅ |
| Nueva entrega web | `/entregas/nueva` | ✅ |
| Detalle de entrega + solicitar revisión + polling | `/entregas/[id]` | ✅ |
| Informe de revisión socrático | `/revisiones/[id]` | ✅ |
| **Editor de rúbricas** | — | ⚠️ PENDIENTE |
| **Panel del docente (heatmap, tendencia)** | — | ⚠️ PENDIENTE |
| **Nueva entrega gráfica** | — | ⚠️ PENDIENTE |
| **Gestión de institución (admin)** | — | ⚠️ PENDIENTE |
| **Registro de auditoría con filtros** | — | ⚠️ PENDIENTE |

### 8.3 Tests

```
14 archivos · 110 tests · TSC 0 errores · Build Next.js limpio (24 páginas)
```

Distribución:
- Criptografía y variables de entorno: 9 tests
- Autenticación (funciones puras): 5 tests
- Cadena de aprobación: 3 tests
- Aislamiento entre instituciones: 8 tests
- Inscripción y generación de códigos: 2 tests
- Institución (pesos de rúbrica): 3 tests
- Grupos (esMiembro, esJefe): 4 tests
- Entrega (validación de dominios): 12 tests
- BDD Fase 3 (escenarios del SPEC): 8 tests
- Revisor LLM (parseo JSON, schema Zod, factory): 19 tests
- Configuración IA (selección personal→institucional): 7 tests
- Rúbrica (pesos, cuestionario, validaciones): 16 tests
- Panel (patrones, tasa de acuerdo, muestras): 14 tests

---

## 9. Lo que falta — trabajo hacia adelante

### 9.1 Prioridad alta (MVP completo para prueba piloto)

**9.1.1 Verificadores deterministas reales**

Los stubs en `revision.service.ts` tienen la interfaz correcta pero devuelven arrays vacíos. Se necesita:

- `ejecutarVerificadoresWeb()` real: lanzar axe-core sobre el preview URL, Lighthouse CLI, ESLint sobre el snapshot. Los procesos deben correr aislados (timeout 5 min, sin red salvo el preview).
- `escanearSecretos()`: integrar gitleaks o trufflehog sobre el snapshot. Si hay hallazgos, excluir el archivo del análisis y registrar hallazgo de severidad alta.

Estos procesos no pueden correr en Vercel (funciones serverless sin estado de filesystem). Opciones:
- Job separado en Railway o Fly.io que recibe el snapshot por webhook
- GitHub Actions runner disparado por webhook
- En el MVP corto plazo: marcar la revisión como completa sin verificadores y anotarlo en el informe

**9.1.2 Entregas modelo grafico**

El schema existe pero las rutas API y el pipeline no están. Se necesita:
- `POST /api/entregas` aceptando `modelo_proyecto: "grafico"` con archivos (PDF, imagen) y enlaces (Figma, Drive)
- Almacenamiento de archivos: Vercel Blob o Cloudflare R2
- Extracción de texto e imágenes de PDF (pdf.js o similar)
- Captura de frames de Figma vía Figma REST API (`/v1/images/{key}`)
- Tabla `respuestas_cuestionario`: el estudiante responde las preguntas del cuestionario antes de solicitar revisión
- Pipeline LLM multimodal: enviar páginas del PDF como imágenes + respuestas del cuestionario
- Pantalla `/entregas/nueva-grafica` con formulario para archivos y cuestionario

**9.1.3 Cliente dual para BD (Neon + local)**

El driver `@neondatabase/serverless` usa HTTP y WebSockets de Neon — no funciona con PostgreSQL local via Docker. Se necesita un cliente dual:

```ts
// src/db/client.ts — pendiente de implementar
if (process.env.NODE_ENV === 'development' && process.env.DATABASE_URL?.includes('localhost')) {
  // usar driver postgres estándar
} else {
  // usar @neondatabase/serverless (actual)
}
```

Mientras no esté resuelto, el desarrollo local debe apuntar a Neon directamente.

**9.1.4 Pantallas de gestión faltantes**

- **Editor de rúbricas**: formulario con validación visual de pesos (suma 100), gestión de dimensiones/criterios, preguntas del cuestionario, ejemplos ancla.
- **Panel del docente**: visualización del heatmap (tabla grupos × dimensiones con colores por nivel promedio), gráfico de tendencia por criterio.
- **Gestión de institución**: admin puede ver y gestionar docentes, materias, carreras, periodos.
- **Registro de auditoría**: tabla filtrable para super_admin y admin.

### 9.2 Prioridad media (siguiente iteración)

**9.2.1 Cola de trabajos robusta**

El pipeline de revisión corre actualmente como `fire-and-forget` (`ejecutarRevision().catch()`). En producción con carga concurrente esto es insuficiente. Se necesita una cola con:
- Persistencia de trabajos (sobrevive reinicios)
- Reintentos configurables por tipo de error
- Visibilidad del estado en el panel del docente
- Límite de concurrencia por institución

Opciones: BullMQ + Redis (Upstash en Vercel), o Inngest (serverless-native job queue).

**9.2.2 Verificación de correo real**

El sistema genera el token de verificación correctamente pero en desarrollo solo lo imprime en consola. Se necesita integrar un proveedor de email transaccional (Resend, SendGrid, Postmark) para enviar el enlace de verificación.

**9.2.3 Modelos ML para criterios de diseño**

El SPEC define una capa de modelos ML ligeros que pre-procesan los artefactos gráficos antes del LLM:
- Densidad visual por página
- Número de familias tipográficas
- Colores dominantes y distancia CIE76
- Detección de grilla

Estos modelos no consumen tokens del usuario. Su salida alimenta el contexto del LLM como evidencia pre-procesada. Requieren:
- Dataset etiquetado por docentes (desde el panel de materia)
- Pipeline de entrenamiento al cierre de cada periodo
- Aprobación del admin antes de desplegar nueva versión
- Rollback disponible desde el panel de institución

**9.2.4 Exportación CSV/PDF**

El docente necesita exportar el estado de la materia para la gestión académica institucional. La ruta `GET /api/materias/[id]/progreso` ya devuelve los datos; falta el endpoint de exportación y la descarga desde el panel.

**9.2.5 MFA para admins y super admins**

El SPEC establece MFA obligatorio (TOTP) para admins y super admins. Actualmente no está implementado. Opciones: `otpauth` + QR en el perfil, o delegar a un proveedor (Clerk, Auth.js).

### 9.3 Prioridad baja (versiones futuras)

**9.3.1 Evaluación de back end, bases de datos y redes**

El MVP cubre solo front end web. Las fases posteriores del SPEC contemplan evaluar back end, APIs, bases de datos, redes y hardware. Cada una requiere su propio set de verificadores deterministas.

**9.3.2 Evaluación oral asistida**

La dimensión "Defensa y justificación" actualmente es 100 % semántica sobre el documento. El SPEC contempla evaluación oral en fases posteriores — el sistema grabaría o transcribiría la defensa y la pasaría al revisor como contexto adicional.

**9.3.3 Integración con sistema académico institucional (SAGA u otro)**

Importar estudiantes, docentes y materias directamente desde el sistema de gestión académica de la institución. Elimina el registro manual y mantiene la sincronización.

**9.3.4 Calificación sumativa**

Actualmente el sistema es 100 % formativo. Una vez estabilizado el proceso, podría exportar las notas finales directamente al sistema académico. Requiere resolución legal/institucional sobre la validez del puntaje del agente.

**9.3.5 Aplicación móvil o PWA**

El front end es responsive pero no es una PWA. Para que los estudiantes puedan subir fotos de trabajos impresos directamente desde el celular (entrega tipo `foto_impreso` del modelo gráfico), una PWA con acceso a cámara sería más conveniente que el flujo actual de subida de archivo.

---

## 10. Decisiones abiertas

Estas preguntas no tienen respuesta oficial del propietario. El sistema implementa la opción por defecto indicada y seguirá haciéndolo hasta que se resuelvan.

| # | Pregunta | Opción por defecto | Estado |
|---|---|---|:---:|
| 1 | ¿Materias compartidas UI/UX tienen una sola rúbrica o una por sección? | Una rúbrica por materia (dos secciones = dos materias) | Abierta |
| 2 | ¿El brief académico tiene formato obligatorio? | Texto libre del docente | Abierta |
| 3 | ¿Grupos de DG trabajan con clientes reales o solo briefs? | El docente decide al crear el grupo | Abierta |
| 4 | ¿Cadena de aprobación super admin aprueba docentes? | No. Super admin → admin → docente → estudiante | ✅ Resuelta |
| 5 | ¿Códigos de inscripción los genera el docente o el admin? | El docente para sus propias materias | ✅ Resuelta |
| 6 | ¿Repositorios privados con GitHub App o token personal? | Token personal por materia en el MVP | Abierta |
| 7 | ¿Proveedor de IA en producción y quién paga el consumo? | Cada usuario su propia clave; NIM institucional de respaldo | ✅ Resuelta |
| 8 | ¿Integración con sistema académico institucional? | No en el MVP | Abierta |
| 9 | ¿Dominio y región de hospedaje? | Vercel + Neon, us-east-1 | Abierta |
| 10 | ¿Figma institucional o cuentas personales? | Cuentas personales con enlace público | Abierta |
| 11 | ¿Habrá Ollama/LM Studio institucional? | No. Cada usuario configura su propio endpoint local | ✅ Resuelta |
| 12 | ¿El sistema guía hacia opciones gratuitas de IA? | Sí, aviso en la pantalla de configuración | ✅ Resuelta |
| 13 | ¿Quién valida los modelos ML de análisis gráfico? | Docentes etiquetan; admin aprueba versión | ✅ Resuelta |
| 14 | ¿El admin recibe alertas de consumo de licencia NIM? | No por ahora | ✅ Resuelta |
| 15 | ¿El estudiante ve estimación de tokens antes de revisar? | No | ✅ Resuelta |

---

## 11. Variables de entorno requeridas

| Variable | Descripción | Requerida en |
|---|---|---|
| `DATABASE_URL` | Connection string de PostgreSQL (Neon en prod, local en dev) | Producción, Preview, Local |
| `NEXTAUTH_SECRET` | 32 bytes base64url para firmar sesiones | Producción, Preview, Local |
| `NEXTAUTH_URL` | URL base del sitio (con https en prod) | Producción, Preview |
| `ENCRYPTION_KEY` | 64 hex chars (32 bytes) para AES-256-GCM de API Keys | Producción, Preview, Local |
| `NODE_ENV` | `production` en Vercel | Producción |
| `SEED_SUPER_ADMIN_EMAIL` | Correo del super admin inicial | Solo seed |
| `SEED_SUPER_ADMIN_PASSWORD` | Contraseña del super admin (mín. 12 chars) | Solo seed |
| `GITHUB_READ_TOKEN` | Token de lectura opcional para repos privados | Producción (opcional) |

La `ENCRYPTION_KEY` es la clave maestra de todas las API Keys de usuarios. **Nunca cambiarla una vez que haya datos en producción** — las claves cifradas quedarían inutilizables.

---

## 12. Instrucciones de despliegue (resumen)

```
1. Neon → New project → SQL Editor → ejecutar 01, 02, 03 de neon/
2. Vercel → New project → repo fallegri/aiteacher → Root Directory: app
3. Variables de entorno en Vercel (ver sección 11)
4. Deploy → primer build debe completar sin errores
5. Verificar: https://dominio.vercel.app → login con admin@aiteacher.local / CambiaEstaClave123
```

Ver `docs/despliegue.md` para instrucciones detalladas paso a paso.

---

## 13. Instrucciones de desarrollo local

```bash
# 1. Levantar PostgreSQL
docker compose up -d

# 2. Instalar dependencias
npm install

# 3. Generar migración (si cambió el schema)
npm run db:generate

# 4. Aplicar migración
npm run db:migrate:local

# 5. Crear super_admin
npm run db:seed:local

# 6. Arrancar el servidor
npm run dev        # http://localhost:3000

# 7. Correr tests
npm test           # 110 tests unitarios
```

> **Nota**: el driver `@neondatabase/serverless` no funciona con Postgres local. Mientras no esté implementado el cliente dual (§9.1.3), apunta `DATABASE_URL` en `.env.local` a Neon directamente o usa el adaptador postgres estándar instalando `postgres` y modificando `src/db/client.ts`.

---

## 14. Principios de seguridad implementados

| Control | Implementación |
|---|---|
| Contraseñas | bcrypt cost 12 + verificación contra HaveIBeenPwned (pendiente) |
| Sesiones | Cookie HttpOnly + Secure + SameSite=Lax + expiración 8h deslizante |
| Tokens | SHA-256 del token raw en BD (nunca el token raw) |
| API Keys de IA | AES-256-GCM, clave maestra fuera de la BD, nunca expuestas en respuestas |
| Contacto del cliente | AES-256-GCM, solo se descifra para roles autorizados |
| Autorización | Verificada en capa de servicio para cada endpoint, nunca solo en interfaz |
| Aislamiento multi-tenant | Todo query filtra por `institucion_id` + membresía del usuario |
| Inyección de prompts | Contenido del repo delimitado y marcado como dato no confiable en el prompt |
| Validación de salida LLM | Schema Zod estricto; salida fuera de schema se descarta y reintenta una vez |
| SSRF | Lista blanca de dominios para repos (github.com) y previews (vercel.app, netlify.app, etc.) |
| Auditoría | Log de aprobaciones, desbloqueos y cambios de rol — solo inserción, nunca modificable |

**Pendientes de seguridad:**
- Rate limiting en login (bloqueo temporal tras 5 fallos)
- MFA TOTP para admins y super admins
- Verificación contra HaveIBeenPwned para contraseñas
- Pruebas formales de SSRF y control de acceso (Fase 7 del SPEC)

---

## 15. Referencias académicas del diseño

La arquitectura de evaluación formativa del sistema está fundamentada en:

| Referencia | Aporte al sistema |
|---|---|
| Hattie & Timperley (2007) | Marco de retroalimentación efectiva: ¿hacia dónde?, ¿cómo va?, ¿qué sigue? |
| Amén Mora et al., ALCON 2025 | Evaluación formativa automatizada con IA: escala 1–4 por criterio, reducción 96–98 % tiempo docente |
| Mora Zambrano (2025) | 40 % variabilidad en precisión de sistemas automatizados; necesidad de calibración |
| Jonsson & Svingby (2007) | Rúbricas analíticas vs. holísticas; descriptores observables para fiabilidad |
| Ruiz Muñoz et al. (2024) | IA en acreditación universitaria: coherencia documento/producto como indicador clave |
| Luckin & Cukurova (2022) | Seguimiento longitudinal: +15 % retención, +22 % satisfacción con retroalimentación |

La documentación completa está en `docs/rubrica-enriquecida.md` y en la carpeta `rag/` del repositorio.
