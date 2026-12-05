# Guía de despliegue — AITeacher en Vercel + Neon

## 1. Preparar la base de datos en Neon

1. Ve a [neon.tech](https://neon.tech) → **New Project**
2. Nombre: `aiteacher`, región: `us-east-1` (o la más cercana)
3. Espera que se cree → copia la **Connection string** de la forma:
   ```
   postgresql://user:pass@ep-xxx-yyy.us-east-1.aws.neon.tech/neondb?sslmode=require
   ```
4. Abre el **SQL Editor** de Neon y ejecuta en orden:
   - `neon/01_tipos_y_tablas.sql`
   - `neon/02_indices_y_fks.sql`
   - `neon/03_seed_super_admin.sql` ← **edita el correo y la contraseña antes**

---

## 2. Desplegar en Vercel

### 2a. Importar el repositorio

1. Ve a [vercel.com](https://vercel.com) → **Add New → Project**
2. Selecciona el repo `fallegri/aiteacher`
3. **Root Directory**: `app` ← importante, el código está en la subcarpeta `app/`
4. Framework: **Next.js** (Vercel lo detecta solo)
5. No hagas deploy todavía — primero añade las variables

### 2b. Variables de entorno

Ve a **Settings → Environment Variables** y añade:

| Variable | Valor | Entornos |
|---|---|---|
| `DATABASE_URL` | La connection string de Neon | Production, Preview |
| `NEXTAUTH_SECRET` | `TpoiodZmby_RvT40k4Ut2H5fzoz7xP9xcwyVoIiwBxY` | Production, Preview |
| `NEXTAUTH_URL` | `https://TU-DOMINIO.vercel.app` | Production |
| `NEXTAUTH_URL` | `https://TU-DOMINIO-preview.vercel.app` | Preview |
| `ENCRYPTION_KEY` | `d372e3afb13c5eb14f780b9db751076ff0637e8f3e39a1484f6dd0db385abe6e` | Production, Preview |
| `NODE_ENV` | `production` | Production |

> **ENCRYPTION_KEY**: guárdala en un gestor de contraseñas. Es la clave maestra que descifra todas las API Keys de los usuarios. Si la cambias después de tener datos, todas las claves quedan inutilizables.

### 2c. Deploy

1. Haz clic en **Deploy**
2. Vercel corre `npm run build` → debe completar sin errores
3. La URL quedará en `https://aiteacher-xxx.vercel.app`

---

## 3. Verificar que funciona

1. Abre `https://tu-dominio.vercel.app`
2. Deberías ver la landing con los botones **Iniciar sesión** / **Crear cuenta**
3. Inicia sesión con:
   - Correo: `admin@aiteacher.local`
   - Contraseña: `CambiaEstaClave123`
4. El panel debe mostrarse con **Sin aprobaciones pendientes**
5. Ve a **IA** y configura tu primer proveedor

---

## 4. Primer uso

### Crear la primera institución (super_admin)
```
POST /api/instituciones
{ "nombre": "Escuela de Ingeniería y Tecnología" }
```

### Registrar un admin
- El admin se registra en `/registro` indicando su rol
- El super_admin aprueba desde el panel

### Registrar una carrera y materia
```
POST /api/instituciones/{id}/carreras
{ "nombre": "Ingeniería de Sistemas", "codigo": "IS" }

POST /api/materias
{
  "institucion_id": "...",
  "carrera_id": "...",
  "nombre": "Desarrollo de Aplicaciones Web",
  "modelo": "web"
}
```
La materia genera automáticamente un código de inscripción de 6 caracteres.

---

## 5. Desarrollo local con la BD de Neon

Si quieres usar Neon también en local (en lugar de Docker):

```bash
# .env.local
DATABASE_URL=postgresql://user:pass@ep-xxx.neon.tech/neondb?sslmode=require
```

Y arranca:
```bash
npm run dev
```

---

## 6. Actualizar producción

Cada push a `main` dispara un deploy automático en Vercel. No se necesita hacer nada manual.

Para migraciones futuras (cuando se agreguen columnas al schema):
```bash
npm run db:generate      # genera nueva migración SQL en src/db/migrations/
# Aplica el SQL en el SQL Editor de Neon
```

---

## 7. Monitoreo

- **Vercel**: Functions → ver logs de cada request
- **Neon**: Dashboard → Monitoring → ver queries lentas
- **Errores de revisión**: tabla `revisiones` con `estado = 'fallido'` y `error_codigo`

---

## Resumen de secretos generados

```
NEXTAUTH_SECRET=TpoiodZmby_RvT40k4Ut2H5fzoz7xP9xcwyVoIiwBxY
ENCRYPTION_KEY=d372e3afb13c5eb14f780b9db751076ff0637e8f3e39a1484f6dd0db385abe6e
```

**Super admin inicial:**
```
correo:    admin@aiteacher.local
contraseña: CambiaEstaClave123  ← cambia esto en el primer login
```
