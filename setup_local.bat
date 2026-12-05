@echo off
cd /d "f:\OneDrive\SDD\Kiro\AITeacher\app"

echo.
echo === Esperando que PostgreSQL arranque ===
timeout /t 5 /nobreak > nul

echo.
echo === Aplicando migracion ===
call npx dotenv-cli -e .env.local -- npx drizzle-kit migrate
echo MIGRATE_EXIT=%ERRORLEVEL%
if %ERRORLEVEL% NEQ 0 (echo ERROR en migracion & goto :end)

echo.
echo === Creando super_admin ===
call npx dotenv-cli -e .env.local -- npx tsx src/db/seed.ts
echo SEED_EXIT=%ERRORLEVEL%

echo.
echo === Verificando usuarios ===
call npx dotenv-cli -e .env.local -- node -e "require('@neondatabase/serverless') && console.log('skip — local uses postgres')" 2>nul || echo "usando driver postgres"
call npx dotenv-cli -e .env.local -- npx tsx -e "import {db} from './src/db/client'; db.query.usuarios.findMany({columns:{correo:true,correo_verificado:true}}).then(r=>{console.log('Usuarios en BD:');r.forEach(u=>console.log(' -',u.correo,'verificado:',u.correo_verificado));process.exit(0)}).catch(e=>{console.error('ERROR:',e.message);process.exit(1)})"
echo.

:end
echo LISTO — corre: npm run dev
