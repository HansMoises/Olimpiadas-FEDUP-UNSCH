# Plan — Fundamentos

1. **Raíz**: `package.json` con workspaces y scripts agregados; `tsconfig.base.json` estricto (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`); ESLint flat config + Prettier.
2. **Dominio** (TDD): primero las pruebas de Vitest, luego la implementación. Sin dependencias de runtime.
3. **Contratos**: Zod; exporta tipos inferidos.
4. **Base de datos**: Drizzle (`drizzle-orm/sqlite-core`); migraciones SQL en `packages/database/migrations`, aplicadas por Wrangler a D1 local. Fechas como texto ISO 8601 UTC (RN-036); tiempos y marcas como enteros (RN-027).
5. **API**: Hono sobre Workers; `wrangler.jsonc` con D1 `DB` apuntando solo a local (`database_id` de marcador, sin recursos reales). El adaptador D1 vive en `apps/api/src/adapters`.
6. **Web**: Vite + React + Tailwind v4 (`@tailwindcss/vite`); tokens CSS tomados del sistema de diseño de Stitch; React Router con dos layouts. Logos desde `assets/logos/institucionales` copiados a `apps/web/public/logos`.
7. **Verificación**: typecheck, lint, test y arranque local de API y web.

Riesgos: versiones nuevas con cambios de API (Tailwind v4, Zod 4) → se fijan las versiones instaladas en el lockfile.
