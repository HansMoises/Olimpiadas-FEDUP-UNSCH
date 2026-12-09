# 35 — Cloudflare: cuotas verificadas y viabilidad (plan Free)

Fuentes: documentación oficial consultada el **2026-12-09**. Hay que revisar las cifras de nuevo antes del Sprint 12, porque Cloudflare las cambia.

## 1. Cuotas verificadas

| Servicio | Límite Free | Reinicio | Al exceder | Fuente |
|---|---|---|---|---|
| Workers: solicitudes | 100 000/día **por cuenta** | 00:00 UTC (19:00 Lima) | Error 1027. Con *fail open* la ruta se comporta como si no hubiera Worker; con *fail closed* devuelve una página de error | [limits](https://developers.cloudflare.com/workers/platform/limits/) |
| Workers: CPU | 10 ms por solicitud HTTP | — | Error 1102 | idem |
| Workers: memoria / subrequests | 128 MB · 50 por invocación | — | — | idem |
| Workers: cantidad / tamaño | 100 Workers por cuenta · 64 MiB | — | — | idem |
| Workers: Cron Triggers | 5 por cuenta | — | — | idem |
| Workers: versiones | 100 más recientes / 30 días | — | — | idem |
| Static Assets | **Gratis e ilimitadas**; 20 000 archivos por versión; 25 MiB por archivo | — | — | [pricing](https://developers.cloudflare.com/workers/platform/pricing/), [billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) |
| D1 | 5 M filas leídas/día · 100 k filas escritas/día · 5 GB total · 500 MB por BD · 10 BD · 50 consultas por invocación · 30 s por consulta | 00:00 UTC | Las consultas fallan con error hasta el reinicio | [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) |
| D1 Time Travel | 7 días | — | — | idem |
| KV | 100 k lecturas/día · 1 000 escrituras/día · 1 000 borrados/día · 1 000 listados/día · 1 GB · 1 escritura/s por clave | 00:00 UTC | La operación falla | [KV](https://developers.cloudflare.com/kv/platform/limits/) |
| R2 | 10 GB-mes · 1 M Clase A/mes · 10 M Clase B/mes · egreso gratis | Mensual | Facturación por excedente | [R2 pricing](https://developers.cloudflare.com/r2/pricing/) |
| Turnstile | Gratis · 20 widgets · 10 hostnames por widget · desafíos ilimitados | — | — | [Turnstile plans](https://developers.cloudflare.com/turnstile/plans/) |
| Workers Logs | Retención de 7 días | — | — | [logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/) |

### Matices importantes verificados
- Las solicitudes a static assets son «free and unlimited». La documentación no dice textualmente que no consuman las 100 000 diarias, pero se deduce, porque los assets se sirven sin invocar el Worker. **Hay que verificarlo empíricamente en el Sprint 2** con las analíticas de la cuenta.
- Con `run_worker_first`, las rutas que coinciden **sí** invocan al Worker y, al exceder la cuota en Free, devuelven 429 en lugar del asset. Por eso no se usará `run_worker_first` en las rutas públicas.
- Si se habilita *Workers Caching*, los cache hits se facturan como invocaciones, assets incluidos. **No se habilita.**
- **Custom Domains de Workers:** generan un certificado avanzado que cubre subdominios de varios niveles (p. ej. `dev.olimpiadas.mesa-maestra.site`) sin suscripción ACM. Universal SSL por sí solo cubre solo un nivel. La página no aclara si esto aplica al plan Free, así que **se prueba primero** con `olimpiadas-dev.mesa-maestra.site` (un nivel) como alternativa segura.
- Un Custom Domain exige que el hostname **no** tenga un registro CNAME existente.

### Sin confirmar (pendiente)
- Si R2 exige registrar un método de pago para activarse (PV-16).
- La asignación Free de Workers Logs bajo el nuevo esquema de Observability (vigente desde el 2026-12-01).
- El comportamiento detallado de `not_found_handling` para el SPA (se verifica en el Sprint 2).
- Si existe un límite práctico de frecuencia de despliegues. No se encontró ninguno documentado; solo la retención de 100 versiones.

## 2. Estado de la cuenta (inspección de solo lectura, 2026-12-09)
- `cf` v0.15.0 con sesión OAuth del solicitante. Wrangler 4 como dependencia local de `apps/api` (no global).
- Una cuenta (ID del panel ya conocido). Zona `mesa-maestra.site`: activa, **plan Free**.
- DNS actual de la zona (no se modificó): `A` del apex y `CNAME www` (proxied), registros `MX` y `TXT` del correo y `AAAA casilla` (proxied). **`olimpiadas` y `olimpiadas-dev` están libres.**
- Workers existentes de otros proyectos: `casilla-sat-huamanga`, `mesa-maestra-api`, `gastospro`. No hay choque con `unsch-fedup-api`. **Comparten la cuota diaria de 100 000 solicitudes de la cuenta**: hay que medir su consumo antes de producción (R-cuota).
- R2 **ya está habilitado** en la cuenta (buckets `casilla-documentos-pruebas` y `mesa-maestra-fotos`) y el perfil de facturación **no muestra método de pago**. Conclusión: la vía principal de ADR-002 (R2 + CDN) es viable sin registrar tarjeta.
- Pendiente con autorización: crear el bucket y la base D1 del proyecto, el primer despliegue a staging y la verificación de caché (doc 30 §5). Nada de esto se ha hecho.
## 3. Presupuesto técnico preliminar
| Recurso | Uso esperado | Costo |
|---|---|---|
| Workers Free (API admin y publicación) | < 5 000 solicitudes/día (estimado; personal administrativo reducido) | S/ 0 |
| Static Assets (SPA) | Ilimitado | S/ 0 |
| D1 (1 BD prod + 1 staging) | < 100 MB; lecturas solo administrativas y de publicación | S/ 0 |
| R2 (instantáneas públicas, si se aprueba) | < 1 GB; Clase B ≪ 10 M/mes con caché CDN (ver doc 30) | S/ 0 dentro de la cuota |
| KV | No necesario inicialmente (YAGNI) | S/ 0 |
| Turnstile | Login administrativo | S/ 0 |
| Dominio | Existente | S/ 0 adicional |

**Objetivo: S/ 0 adicional al mes.** No es una garantía; depende del consumo compartido de la cuenta y de las pruebas de carga.
