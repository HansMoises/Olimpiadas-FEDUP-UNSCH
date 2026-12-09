# 15 — Arquitectura de software (Sprint 1, borrador)

> Basado en las propuestas ADR-001, ADR-002 y ADR-007, todavía pendientes de aprobación formal. Ver `30_Estrategia_Cache.md` para la justificación cuantitativa.

## 1. Estilos
- **Despliegue:** serverless en Cloudflare (Workers, Static Assets, D1 y R2 opcional).
- **Organización:** monolito modular con un módulo por subdominio deportivo.
- **Núcleo:** hexagonal (puertos y adaptadores). `domain` no importa Hono, Drizzle ni APIs de Cloudflare.

## 2. Diagrama de despliegue (tres planos)

Editable en draw.io: abrir con *Arrange ▸ Insert ▸ Advanced ▸ Mermaid* o ver el enlace en `50_Progreso_Proyecto.md`.

```mermaid
flowchart LR
  subgraph Publico["Plano de consulta pública"]
    V([Visitante móvil/PC])
    SPA["SPA React + PWA<br>Workers Static Assets"]
    SNAP["Instantáneas JSON<br>manifest + datos.vN.json"]
  end
  subgraph Admin["Plano administrativo"]
    A([Personal FEDUP])
    ACC["Cloudflare Access<br>+ Turnstile"]
    API["Worker API Hono<br>/api/v1 · RBAC"]
    D1[("D1<br>datos oficiales + auditoría")]
  end
  subgraph Pub["Plano de publicación"]
    GEN["Generador de instantáneas"]
    R2[("R2 + CDN<br>vía principal")]
  end
  V --> SPA
  SPA -->|polling manifiesto 30–60 s| R2
  SPA -.->|respaldo si falla R2| SNAP
  A --> ACC --> API --> D1
  API -->|resultado validado| GEN
  GEN --> R2
  GEN -.->|consolidación diaria vía CI| SNAP
```

## 3. Contexto C4 (nivel 1)

```mermaid
C4Context
  Person(pub, "Público", "Estudiantes, docentes, familias")
  Person(adm, "Organización", "FEDUP UNSCH: registro, validación, comunicaciones")
  System(sys, "UNSCH SPORTS", "Programación, resultados, clasificación, medallero, reportes")
  System_Ext(cf, "Cloudflare", "CDN, Workers, D1, R2, Access, Turnstile")
  System_Ext(gh, "GitHub", "Código y CI/CD")
  Rel(pub, sys, "Consulta (HTTPS, sin login)")
  Rel(adm, sys, "Gestiona (HTTPS + Access/MFA)")
  Rel(sys, cf, "Se ejecuta en")
  Rel(gh, cf, "Despliega con Wrangler")
```

## 4. Capas hexagonales

| Capa | Paquete | Contenido | Depende de |
|---|---|---|---|
| Dominio | `packages/domain` | Entidades, objetos de valor (`Marca`, `TiempoCentesimas`), reglas puras: tablas de grupo, desempates, medallero, fixture, sorteo con semilla, asignación de carriles | nada |
| Contratos | `packages/contracts` | Esquemas Zod y tipos compartidos de la API y de las instantáneas | domain (tipos) |
| Aplicación | `apps/api/src/application` | Casos de uso (`RegistrarResultado`, `ValidarResultado`, `PublicarInstantanea`) y **puertos** (`ResultadoRepo`, `AlmacenInstantaneas`, `Auditoria`, `Reloj`) | domain, contracts |
| Adaptadores | `apps/api/src/adapters`, `packages/database` | Drizzle/D1, R2, Hono (HTTP), Access (identidad) | aplicación |
| Presentación | `apps/web` | React: público y admin (rutas separadas, carga diferida) | contracts |

## 5. Módulos de dominio (límites)
`ediciones` · `participantes` (escuelas, deportistas, equipos, inscripciones) · `competencias` (disciplinas, categorías, fases, grupos, fixture, sedes) · `resultados` (registro, validación, publicación, eventos) · `individuales` (natación, atletismo, combate) · `clasificacion` (tablas, medallero, puntaje general, récords) · `contenidos` (noticias, reglamentos, galería) · `identidad` (usuarios, roles, auditoría) · `reportes` (en el navegador).

## 6. Flujo crítico: resultado → público

```mermaid
sequenceDiagram
  participant R as Resp. resultados
  participant API as Worker API
  participant D1 as D1
  participant V as Resp. validación
  participant G as Generador
  participant S as R2/CDN
  participant P as Público
  R->>API: POST /admin/results (Idempotency-Key)
  API->>D1: INSERT resultado (PENDIENTE) + auditoría
  V->>API: POST /admin/results/{id}/validate
  API->>API: verificar RBAC y RN-032 (no auto-validar)
  API->>D1: estado VALIDADO→PUBLICADO + auditoría
  API->>G: publicar(edición)
  G->>D1: leer vistas públicas
  G->>S: PUT datos.vN.json + manifest.json
  P->>S: GET manifest.json (cada 30–60 s)
  S-->>P: versión N → descarga datos.vN.json
```
