# 36 — Respaldo y recuperación (R-08, Sprint 12)

## Qué se respalda
| Componente | Cómo | Dónde |
|---|---|---|
| D1 (fuente de verdad) | Exportación **solo de datos** con `wrangler d1 export --no-schema` (sin `d1_migrations`) | `backups/` (fuera del repositorio: contiene datos personales) |
| Esquema de D1 | Migraciones versionadas en `packages/database/migrations` | Repositorio |
| Instantáneas públicas (R2) | No se respaldan: se **regeneran** desde D1 con «Publicar» | — |
| Secretos | `CF_ANALYTICS_TOKEN` se recrea en el dashboard (solo lectura) | Cloudflare |

## Por qué solo datos
El export completo de D1 crea las tablas en **orden alfabético** y no se puede restaurar tal cual: `asignacion_rol` se crea antes que `usuario` y falla la clave foránea (verificado el 2026-12-10). El procedimiento correcto es: **migraciones del repositorio + datos**. El archivo de datos usa `defer_foreign_keys`, así que el orden de las filas no importa.

## Respaldo y prueba de restauración (un comando)
```
npm run db:respaldo:staging
```
1. Exporta los datos de staging a `backups/d1-staging-<fecha>.sql`.
2. Crea una D1 local aislada (`.wrangler/restauracion`), aplica las migraciones e importa los datos.
3. Compara las filas de las 29 tablas. Resultado del 2026-12-10: **29/29 tablas idénticas**.

## Restaurar en un incidente
1. **Error de datos reciente (< 7 días): D1 Time Travel** (plan Free: 7 días).
   ```
   npx wrangler d1 time-travel info DB --env staging --timestamp <ISO>
   npx wrangler d1 time-travel restore DB --env staging --timestamp <ISO>
   ```
   Antes de restaurar, anota el *bookmark* actual que muestra `info`: permite deshacer la restauración.
2. **Base perdida o corrupta:** crea una D1 nueva, aplica las migraciones (`wrangler d1 migrations apply DB --remote --env <entorno>`) e importa el último respaldo (`wrangler d1 execute DB --remote --env <entorno> --file backups/<archivo>.sql`). Luego actualiza el `database_id` en `wrangler.jsonc` y despliega.
3. **Después de restaurar:** en el panel, «Publicar», para regenerar la instantánea pública desde los datos restaurados.

## Respaldo automático diario en Cloudflare (Sprint 14, autorizado 2026-12-10)
- **Cuándo:** cron del Worker de producción `0 0 * * *` (00:00 UTC = 19:00 Lima, al reiniciarse las cuotas). Staging no tiene cron (solo a pedido).
- **Dónde:** bucket R2 **privado** `unsch-fedup-respaldos-prod` (sin dominio ni acceso público: contiene datos personales). Staging: `unsch-fedup-respaldos-staging`.
- **Qué:** un JSON `d1/<instante>.json` con todas las tablas (excepto internas y `d1_migrations`), los conteos por tabla y la última migración aplicada; el puntero `d1/ultimo.json` apunta al más reciente. Se conservan **30 días** (se podan en cada ejecución).
- **Auditoría:** cada respaldo deja `RESPALDO_CREADO` (sin datos personales: solo tablas, filas, bytes y migración).
- **A pedido:** Panel → Operación → «Respaldar ahora» (solo ADMIN, `POST /api/v1/admin/respaldos`), p. ej. antes de anular una llave o corregir resultados en bloque. La misma tarjeta muestra el último respaldo y avisa si tiene más de 26 h.
- **Prueba de restauración desde R2:** `node pruebas/recuperacion/restaurar-desde-r2.mjs <local|staging|production>` descarga el último respaldo a `backups/` (ignorado por git), lo convierte a SQL de solo datos, lo carga en una D1 local aislada tras aplicar las migraciones del repositorio y compara tabla por tabla. Verificado en local el 2026-12-10: **29/29 tablas idénticas** (246 filas).
- **Restaurar en un incidente:** igual que arriba, pero cargando el `.sql` generado en la D1 destino (vacía y migrada) con `npx wrangler d1 execute <db> --remote --env <entorno> --file backups/<archivo>.sql`, solo con autorización.

## Frecuencia durante los juegos
El respaldo diario es automático. Además, «Respaldar ahora» antes de operaciones delicadas y revisar a diario la tarjeta de respaldo en Operación. Para una copia fuera de Cloudflare, ejecutar `npm run db:respaldo:staging` (o su equivalente de producción) y guardar el archivo según las políticas de la universidad. Los archivos contienen datos personales (Ley 29733).
