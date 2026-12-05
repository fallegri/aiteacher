# AITeacher — Sistema de Revisión Formativa de Proyectos

Plataforma donde estudiantes de Ingeniería de Sistemas y Diseño Gráfico presentan proyectos académicos. Un agente de IA revisa cada entrega contra la rúbrica del docente y devuelve retroalimentación socrática sin entregar soluciones.

## Stack

- **Next.js 16** (App Router, TypeScript)
- **PostgreSQL** (Neon en producción, Docker local)
- **Drizzle ORM**
- **Vitest** (110 tests)

## Modelos de proyecto

| Modelo | Carrera | Entrega |
|---|---|---|
| `web` | Sistemas / DG (materias UI) | Repositorio GitHub + preview desplegado |
| `grafico` | Diseño Gráfico | PDF, Figma, foto de impreso + cuestionario teórico |

## Proveedores de IA

Cada usuario aporta su propia API Key — el sistema no tiene ninguna clave de plataforma:

- Anthropic (Claude), Google (Gemini), xAI (Grok), NVIDIA NIM
- Modelos locales: Ollama, LM Studio
- Respaldo institucional: NVIDIA NIM configurado por el admin

## Desarrollo local

```bash
docker compose up -d        # PostgreSQL en :5432
npm install
npm run db:generate         # genera migración desde el schema
npm run db:migrate:local    # aplica migración
npm run db:seed:local       # crea el super_admin (ver .env)
npm run dev                 # http://localhost:3000
npm test                    # 110 tests
```

Variables en `.env.local` (ver `.env.example`).

## Estructura

```
src/
├── app/api/          # Rutas REST (auth, aprobaciones, grupos, entregas, revisiones, rúbricas, paneles)
├── db/schema/        # 16 tablas Drizzle
├── lib/
│   ├── revisores/    # Adaptadores LLM (Anthropic, Gemini, OpenAI-compat)
│   └── crypto.ts     # AES-256-GCM
├── services/         # Lógica de negocio
└── tests/unit/       # Vitest
```

## Fases implementadas

- ✅ F0: Base, CI, Docker, env
- ✅ F1: Identidad, roles, cadena de aprobación
- ✅ F2: Multi-institución, aislamiento
- ✅ F2b: Configuración IA por usuario e institución
- ✅ F3: Grupos, entregas web, bloqueos, rate limit
- ✅ F4: Pipeline de revisión (multi-proveedor, GitHub API)
- ✅ F5: Rúbricas versionadas, validación de pesos, cuestionario
- ✅ F6: Panel docente, heatmap, auditoría del revisor

Pendiente: entregas modelo `grafico`, endurecimiento de seguridad, despliegue.
