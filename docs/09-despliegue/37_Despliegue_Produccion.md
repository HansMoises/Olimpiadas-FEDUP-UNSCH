# 37 — Despliegue y operación de producción (Sprint 13)

## Entornos
| Entorno | Dirección | Worker | D1 | R2 | Access |
|---|---|---|---|---|---|
| Staging | https://unsch-fedup-api-staging.hans-garcia-27.workers.dev | `unsch-fedup-api-staging` | `unsch-fedup-staging` | `unsch-fedup-snapshots-staging` | «UNSCH FEDUP — panel (staging)» |
| **Producción** | **https://juegos.mesa-maestra.site** | `unsch-fedup-api-prod` (sin workers.dev) | `unsch-fedup-prod` (ENAM) | `unsch-fedup-snapshots-prod` | «UNSCH FEDUP - panel (produccion)» |

DNS (autorizado el 2026-12-10): el dominio propio del Worker creó **un único registro** `AAAA juegos.mesa-maestra.site` (con proxy). Los registros de la web principal, el correo (MX/TXT) y `casilla` no se modificaron (9 → 10 registros).

## Datos iniciales de producción
Migraciones 0000–0009, catálogo aportado (edición 2027, 31 escuelas, 11 disciplinas y 15 competencias), reglas **propuestas** y el solicitante como ADMIN (auditado). **Sin datos demostrativos (RN-026)**: ni sedes de ejemplo, ni usuarios demo, ni participantes. Las sedes oficiales se registran en Panel → Programación → Sedes.

## Desplegar
```
npm run deploy:staging       # staging
npm run deploy:production    # producción
node scripts/humo.mjs https://juegos.mesa-maestra.site production
```
`scripts/desplegar.mjs`:
1. compila la web con `VITE_ENTORNO` (en producción la portada no muestra datos demostrativos);
2. aplica las migraciones pendientes;
3. en producción, **se detiene si encuentra filas con `es_demo = 1`**;
4. despliega.

**No usar `wrangler deploy` directamente:** podría publicar una compilación de otro entorno.

## Revertir
- **Código:** `npx wrangler deployments list --env production` y luego `npx wrangler rollback <version-id> --env production` (el Worker y sus assets vuelven a la versión anterior en segundos).
- **Datos:** doc 36 (D1 Time Travel o respaldo + migraciones).

## Durante los juegos
- **Congelamiento:** no desplegar código el último día (finales y clausura) salvo una corrección crítica aprobada.
- **Respaldo diario automático** (cron 19:00 Lima, bucket privado, 30 días; doc 36). Revisar a diario Panel → Operación: tarjeta de respaldo y semáforos de cuota.
- **Datos públicos:** el sitio lee las instantáneas de `https://datos-juegos.mesa-maestra.site` (R2 con dominio propio, CORS solo para `juegos.mesa-maestra.site`); si ese dominio falla, el cliente cae a `/api/v1/publico` (ruta del Worker).
- **Accesos:** cada cuenta nueva se crea en Panel → Usuarios **y** se agrega su correo a la política de Access de producción (Zero Trust → Access → Applications → «UNSCH FEDUP - panel (produccion)» → Policies).

## Pendientes antes de difundir
- Fecha oficial de inauguración (PV-01), sedes (PV-06), reglamentos y fórmula de puntaje (PV-02/03/04), logos vectoriales (PV-07/08) y texto del consentimiento (PV-11).
- Token de analíticas en producción (opcional): `npx wrangler secret put CF_ANALYTICS_TOKEN --env production` con el mismo token de solo lectura.
