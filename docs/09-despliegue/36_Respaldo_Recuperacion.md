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

## Frecuencia propuesta durante los juegos
Respaldo diario al cierre de cada jornada (19:00 de Lima, cuando se reinician las cuotas), con la prueba de restauración incluida. Conservar los respaldos fuera del equipo personal según las políticas de la universidad. Los archivos contienen datos personales (Ley 29733).
