# Spec — Fundamentos (EP-01, Sprint 2)

## Objetivo
Dejar una base técnica que compile, pruebe y corra en local, sobre la que se construyen todas las épicas: monorepo, dominio puro con pruebas, contratos, esquema D1 inicial, API Worker mínima y shell visual del portal y del panel.

## Alcance
- Monorepo npm workspaces (ADR-007): `apps/web`, `apps/api`, `packages/domain`, `packages/contracts`, `packages/database`.
- `packages/domain`: objetos de valor `TiempoCentesimas`, `DistanciaMilimetros`, `EstadoParticipacion`; máquina de estados del resultado (doc 16 §3.4) con la regla de separación de funciones (RN-032).
- `packages/contracts`: esquemas Zod del manifiesto y de la salud de la API.
- `packages/database`: esquema Drizzle inicial (edición, escuela, disciplina, sede, auditoría) y migración SQL para D1 **local**.
- `apps/api`: Worker Hono con `GET /api/v1/health` y `/api/v1/admin/*` reservado (401 sin identidad). Configuración `wrangler.jsonc` sin IDs de recursos reales.
- `apps/web`: React + Vite + Tailwind v4 con los tokens de Stitch («Guindo Deportivo»), layout público (header con logos, footer, navegación inferior móvil) y layout admin (sidebar), con rutas vacías.
- Datos demostrativos etiquetados, solo locales (RN-026).

## Fuera de alcance
Despliegues, recursos en la cuenta de Cloudflare, DNS, autenticación real (Sprint 3), lógica de competencias.

## Criterios de aceptación
- CA1: `npm run typecheck`, `npm run lint` y `npm test` pasan desde la raíz.
- CA2: `TiempoCentesimas` formatea 5788 → `57.88` y 6245 → `1:02.45`; rechaza negativos y no enteros.
- CA3: La máquina de estados rechaza transiciones inválidas y que el validador sea el registrador.
- CA4: `npm run dev -w apps/api` responde `GET /api/v1/health` con `{ status: "ok" }` validado por el contrato.
- CA5: `npm run dev -w apps/web` muestra el shell público con los logos oficiales y la etiqueta «DATOS DEMOSTRATIVOS».
- CA6: La migración se aplica en D1 local con `wrangler d1 migrations apply --local`.
- CA7: El dominio no importa nada de Hono, Drizzle ni Cloudflare (verificable por grep en CI).

## Trazabilidad
EP-01 · RN-026/027/032/034/036 · ADR-003/007/008/009 · doc 16 · doc 19 §2.
