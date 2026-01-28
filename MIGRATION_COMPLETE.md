Resumen final de la migración a Supabase

Estado actual
- Esquema aplicado en staging: `db/migrations/001_create_schema.sql` ✅
- RPCs aplicadas y verificadas: `db/migrations/002_rpcs.sql` ✅
- Plantilla RLS añadida en `db/migrations/003_rls.sql` (NO habilitada) ⚠️
- Scripts de migración añadidos y ejecutados: `scripts/migrate/all-migrate.js`, `smoke-test.js`, `full-smoke.cjs` ✅
- Cambios frontend: `src/lib/supabase.ts`, `App.tsx` actualizados para persistencia en Supabase ✅

Resultados automáticos
- Ejecutado `scripts/migrate/full-smoke.cjs` en staging — `complete_task` OK; `redeem_reward` devolvió `insufficient_points` para usuario de prueba (comportamiento esperado). ✅

Archivos añadidos por el proceso
- `PR_DESCRIPTION.md`, `DEPLOY_CHECKLIST.md`
- `scripts/rls/*` helpers (enable-rls, ROTATE_SERVICE_ROLE_KEY.md)
- `scripts/migrate/*` (smoke tests, verify scripts)

Pasos manuales restantes (requeridos para completar migración con seguridad)
1. QA E2E en staging (obligatorio):
   - Probar todos los flujos UI: crear/editar/eliminar tareas, completar tarea, canjear recompensa (usuario con puntos), notificaciones, sesiones de varios usuarios.
   - Verificar que la app no usa `SUPABASE_SERVICE_ROLE_KEY` en cliente.

2. Revisar y ajustar políticas RLS (opcional por ahora):
   - Una vez QA completado, aplicar `db/migrations/003_rls.sql` en staging, probar, luego en producción.

3. Rotar `SUPABASE_SERVICE_ROLE_KEY` (recomendado tras verificación): seguir `scripts/rls/ROTATE_SERVICE_ROLE_KEY.md`.

4. Abrir PR en el repositorio remoto con todos los cambios: incluir `PR_DESCRIPTION.md` y `DEPLOY_CHECKLIST.md`. Yo preparé el contenido listo para pegar.

Comandos útiles (ejecutar desde el repo local)
```bash
# Ejecutar tests completos (usa SERVICE_ROLE_KEY)
export SUPABASE_URL="https://<project>.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="<SERVICE_ROLE_KEY>"
node scripts/migrate/full-smoke.cjs

# Verificar permisos del frontend (usa ANON key)
export SUPABASE_URL="https://<project>.supabase.co"
export SUPABASE_ANON_KEY="<ANON_KEY>"
node scripts/migrate/verify-frontend-access.cjs
```

Si quieres, puedo:
- Generar el cuerpo del PR listo para pegar (lo tengo preparado). 
- Intentar habilitar RLS en staging bajo tu confirmación (necesitarás ejecutar SQL editor o dar permiso para usar la service key aquí). 
- Preparar y/o ejecutar rotación de la `SERVICE_ROLE_KEY` (requiere interacción en dashboard o claves nuevas).
