# CLAUDE.md — UNSCH FEDUP (18° Juegos Inter Escuelas 2027 FEDUP UNSCH)

Plataforma web pública + administrativa para los Juegos Inter Escuelas de la UNSCH (Ayacucho, Perú).
Nombre técnico: `UNSCH FEDUP` (recursos Cloudflare con prefijo `unsch-fedup`, decisión del solicitante 2026-12-09). Nombre visible obligatorio: **18° JUEGOS INTER ESCUELAS 2027 FEDUP UNSCH**.

## Leer al iniciar sesión
1. Este archivo.
2. `docs/00-contexto/00_Contexto_Maestro.md`, el resumen del proyecto que se usa como fuente de verdad.
3. `docs/11-gestion-proyecto/50_Progreso_Proyecto.md`, con el estado actual y la siguiente tarea.
4. `docs/00-contexto/Pendientes_Validacion.md`, con la información que **no** se debe inventar.
5. `docs/11-gestion-proyecto/48_Decisiones_Arquitectura.md`, el registro de ADR.

## Metodología
SDD + Scrum. Ninguna funcionalidad se programa sin `specs/<modulo>/spec.md`, `plan.md`, `tasks.md` y `checklist.md`.
Trazabilidad: RF → RN → HU → spec → tarea → código → prueba → criterio de aceptación.

## Stack (propuesto, sin instalar aún)
React + TypeScript + Vite + Tailwind + shadcn/ui · Hono sobre Cloudflare Workers · D1 + Drizzle · Workers Static Assets · R2 (pendiente de ADR-002) · Vitest, Playwright, k6, axe-core.
Arquitectura: despliegue serverless, organización como monolito modular y núcleo hexagonal (el dominio no depende de Cloudflare, Hono ni Drizzle).

## Restricciones críticas
- **Lectura pública sin Worker:** el público consume instantáneas JSON publicadas (ver `docs/03-arquitectura/30_Estrategia_Cache.md`). Nunca D1 por visita.
- Datos demostrativos separados de los oficiales y etiquetados. No inventar fechas, sedes, resultados históricos, reglamentos ni fórmulas de puntuación.
- Tiempos y marcas en enteros (centésimas de segundo / milímetros). Nunca float.
- Zona horaria `America/Lima`. Idioma `es-PE`, con estructura i18n.
- Cloudflare Free. Sin pagos, DNS, despliegues ni cambios en Mesa Maestra sin autorización expresa.
- Usar el `cf` CLI para la cuenta y el DNS; Wrangler (dependencia local) cuando exista `wrangler.jsonc`.
- Sin secretos en el repositorio; `.env.example` sin valores reales.
- Google Stitch: proyecto `15984697739099988265`, sistema de diseño `assets/1344316742025272591`. Generar pantallas de una en una y, tras un timeout, consultar antes de reintentar.

## Comandos
Monorepo npm workspaces (`apps/web`, `apps/api`, `packages/{domain,contracts,database}`). Node ≥ 22.
- `npm test` · `npm run typecheck` · `npm run lint` · `npm run format`
- `npm run dev:api` (Wrangler, http://localhost:8787) · `npm run dev:web` (Vite, http://localhost:5173, proxy `/api`)
- `npm run db:migrate:local` · `npm run db:seed:catalogo:local` (edición, 31 escuelas y catálogo aportados) · `npm run db:seed:local` (datos demo, solo local; después del catálogo) · `npm run db:generate` (Drizzle)
- Tras cambiar `apps/api/wrangler.jsonc`: `npm run types -w @unsch/api`.
- Identidad local: la API acepta `X-Dev-Usuario: <correo>` solo con `APP_ENV=local` (usuarios demo `admin|registra|valida|nuevo@fedup.demo` en la semilla). En staging/producción solo Cloudflare Access.
- Los datos nunca van en migraciones (CI lo verifica); los demo están en `packages/database/seeds/`.

## Estado
Sprints 0–13 completos. **Producción: https://juegos.mesa-maestra.site** (Worker `unsch-fedup-api-prod`, D1 `unsch-fedup-prod`). Staging: https://unsch-fedup-api-staging.hans-garcia-27.workers.dev. Desplegar SIEMPRE con `npm run deploy:<staging|production>` y verificar con `node scripts/humo.mjs <url> <entorno>`. Sigue el Sprint 14 (operación durante el evento). Ver 50_Progreso_Proyecto.md.
