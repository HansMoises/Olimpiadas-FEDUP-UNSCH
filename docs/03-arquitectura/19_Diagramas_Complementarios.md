# 19 — Diagramas complementarios (Sprint 1)

Complementa `15_Arquitectura_Software.md` (despliegue, C4 nivel 1, secuencia) y `16_Modelo_Dominio.md` (contextos y estados).

## 1. C4 nivel 2 — Contenedores

```mermaid
C4Container
  title UNSCH SPORTS — contenedores (propuesta, ADR-002 pendiente)
  Person(visitante, "Visitante", "Consulta sin cuenta")
  Person(staff, "Personal FEDUP", "Organizadores, registradores, validadores")
  System_Boundary(cf, "Cloudflare (plan Free)") {
    Container(spa, "Web (React + Vite)", "Static Assets", "Portal público y panel admin; PWA")
    Container(api, "API admin", "Worker + Hono", "Casos de uso, RBAC, auditoría, generador de instantáneas")
    ContainerDb(d1, "D1", "SQLite", "Datos operativos y auditoría")
    ContainerDb(r2, "Instantáneas", "R2 + CDN (o Static Assets)", "manifest.json + datos.vN.json")
    Container(access, "Access / Turnstile", "Zero Trust", "Identidad del personal y anti-bots")
  }
  Rel(visitante, spa, "HTTPS")
  Rel(spa, r2, "GET manifest cada 30–60 s y datos.vN")
  Rel(staff, spa, "HTTPS")
  Rel(spa, api, "REST JSON, solo /admin/*")
  Rel(api, access, "verifica JWT")
  Rel(api, d1, "Drizzle")
  Rel(api, r2, "PUT instantáneas")
```

Regla clave: el visitante **nunca** invoca el Worker ni D1 (doc 30).

## 2. Pipeline CI/CD (propuesto; se implementa en el Sprint 2)

```mermaid
flowchart LR
  A[Push / PR] --> B[Instalar deps con lockfile]
  B --> C[Lint + typecheck]
  C --> D[Vitest: dominio y aplicación]
  D --> E[Build web y worker]
  E --> F[Playwright + axe sobre preview local]
  F --> G{¿rama main?}
  G -- no --> H[Reporte en el PR]
  G -- sí --> I[Deploy a staging<br/>olimpiadas-dev]
  I --> J[Migraciones D1 staging]
  J --> K[Smoke tests + verificación de caché]
  K --> L{Aprobación manual<br/>del solicitante}
  L -- aprobado --> M[Deploy producción<br/>olimpiadas.mesa-maestra.site]
  M --> N[Migraciones D1 prod con Time Travel como respaldo]
```

- Los secretos van en Wrangler Secrets y en los secretos del CI; nunca en el repositorio.
- El primer despliegue público y cualquier cambio de DNS requieren autorización expresa (CLAUDE.md).

## 3. Secuencia — corrección de un resultado publicado (CU-13)

```mermaid
sequenceDiagram
  participant V as Resp. validación
  participant API as Worker API
  participant D1 as D1
  participant G as Generador
  participant S as CDN
  V->>API: POST /admin/results/{id}/corrections (motivo, Idempotency-Key)
  API->>D1: nueva versión PENDIENTE (la vigente sigue PUBLICADA)
  API->>D1: auditoría (antes/después, motivo)
  API->>G: publicar (marca «en revisión»)
  G->>S: datos.vN+1.json + manifest
  Note over V,S: Otro validador (≠ autor de la corrección) valida la nueva versión
  API->>D1: nueva versión PUBLICADA, anterior → CORREGIDO
  API->>G: publicar
  G->>S: datos.vN+2.json + manifest
```
