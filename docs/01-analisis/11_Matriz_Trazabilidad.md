# 11 — Matriz de trazabilidad (Sprint 1)

Cadena: **RF → RN → HU → CU → Pantalla → Épica/Sprint → Spec → Prueba**.
Las columnas *Spec* y *Prueba* se completan cuando se crea cada `specs/<modulo>/` (SDD) y su suite. Pantallas: P01…P12 de `26_Prototipos_Stitch.md`.

| RF | Descripción corta | RN | HU | CU | Pantalla | Épica (Sprint) | Spec | Prueba prevista |
|---|---|---|---|---|---|---|---|---|
| RF-001 | Portada | RN-020/025 | HU-001 | CU-01 | P01, P12 | EP-06 (5–6) | `specs/portal-publico` | E2E Playwright + axe |
| RF-002 | Directorio de escuelas | RN-030 | HU-041 | CU-01 | — (pendiente) | EP-06 (5–6) | `specs/portal-publico` | E2E |
| RF-003 | Perfil de escuela | RN-030 | HU-041 | CU-01 | — (pendiente) | EP-06 (5–6) | `specs/portal-publico` | E2E |
| RF-004 | Catálogo configurable | RN-012 | HU-021 | CU-06 | — (admin) | EP-03 (4) | `specs/catalogo` | Unit + integración |
| RF-005 | Ediciones | RN-001/002/022 | HU-020 | CU-06 | — (admin) | EP-03 (4) | `specs/ediciones` | Unit + integración |
| RF-006 | Inscripciones | RN-007/008/010/030 | HU-022 | CU-07 | — (admin) | EP-04 (4) | `specs/inscripciones` | Unit + integración |
| RF-007 | Sorteos auditables | RN-033 | HU-030 | CU-08 | — (admin) | EP-05 (5) | `specs/sorteos` | Unit (determinismo) |
| RF-008 | Fase de grupos | RN-012/013/017 | HU-051 (tabla del grupo) | CU-03 | P04 (tabla grupo) | EP-05 (5) | `specs/clasificacion` | Unit (desempates) |
| RF-009 | Programación | RN-011/025 | HU-032, HU-040 | CU-02, CU-09 | P03 | EP-05/06 (5–6) | `specs/programacion` | E2E + unit conflictos |
| RF-010 | Fixture y conflictos | RN-011 | HU-031 | CU-09 | — (admin) | EP-05 (5) | `specs/fixture` | Unit + propiedades |
| RF-011 | Centro de resultados | RN-014/025 | HU-001 | CU-03 | P02 | EP-07 (6) | `specs/resultados` | E2E |
| RF-012 | Detalle de encuentro | RN-017 | HU-051 | CU-03 | P04 | EP-07 (6) | `specs/resultados` | E2E + axe |
| RF-013 | Llaves eliminatorias | RN-012 | — | CU-03 | — (pendiente) | EP-11 (8) | `specs/clasificacion` | Unit |
| RF-014 | Individuales (combate, etc.) | RN-027/034 | HU-062 | CU-10 | — (pendiente) | EP-08 (7) | `specs/individuales` | Unit |
| RF-015 | Natación | RN-027/028/034 | HU-060 | CU-10, CU-03 | P05, P11 | EP-09 (7) | `specs/natacion` | Unit (formato tiempos) + E2E |
| RF-016 | Atletismo | RN-027/028/034 | HU-061 | CU-10, CU-03 | P06 | EP-10 (7) | `specs/atletismo` | Unit (mejor marca) + E2E |
| RF-017 | Clasificación general | RN-019 | HU-070 | CU-04 | P07 | EP-11 (8) | `specs/clasificacion` | Unit (sin regla → no publica) |
| RF-018 | Medallero | RN-018/023 | HU-071 | CU-04 | P08 | EP-11 (8) | `specs/medallero` | Unit + E2E |
| RF-019 | Estadísticas | RN-017/031 | — | CU-03 | — | EP-12 (8) | `specs/estadisticas` | Unit |
| RF-021 | Récords | RN-028 | HU-072 | CU-03 | P05, P06 | EP-12 (8) | `specs/records` | Unit |
| RF-024 | Noticias y comunicados | RN-025 | HU-032 | CU-16 | P01 | EP-15 (8–10) | `specs/contenidos` | E2E |
| RF-027 | Autenticación con MFA | RN-021 | HU-010 | CU-05 | P09 v2 | EP-02 (3) | `specs/identidad` | E2E + seguridad |
| RF-028 | Dashboard | RN-021 | HU-013 | — | P10 | EP-02 (3) | `specs/dashboard` | E2E |
| RF-029 | Formularios de resultados | RN-027/029/034 | HU-002, HU-060–062 | CU-10 | P11 | EP-07–10 (6–7) | `specs/resultados` | Unit + E2E |
| RF-030 | Flujo de estados | RN-014/015/016/032 | HU-003, HU-050 | CU-11, CU-13 | P10, P11 | EP-07 (6) | `specs/resultados` | Unit (máquina de estados) + E2E |
| RF-031 | Reportes Word/PDF | RN-024 | HU-080 | CU-14 | — | EP-13 (9) | `specs/reportes` | Snapshot de documentos |
| RF-032 | Usuarios y roles | RN-021/032 | HU-011 | CU-15 | — | EP-02 (3) | `specs/identidad` | Unit (RBAC) + E2E |
| RF-033 | Auditoría | RN-016/023 | HU-012 | todos | P10 | EP-02 (3) | `specs/auditoria` | Integración |
| RF-035 | Monitoreo de cuotas | — | HU-090 | — | P10 | EP-16 (10) | `specs/monitoreo` | Integración |
| RF-036 | Instantáneas versionadas | RN-025/030 | HU-042 | CU-12 | — (transversal) | EP-06 (5) | `specs/publicacion` | Integración + carga k6 |

## Cobertura actual
- **RF Must con HU:** 25 de 25. RF Should/Could sin HU todavía: RF-013 (llaves), RF-019 (estadísticas), RF-020, RF-022, RF-023, RF-025, RF-026, RF-034, RF-037 y RF-038; se redactan en el refinamiento del sprint que los implementa.
- **Pantallas pendientes de prototipo:** directorio y perfil de escuela, llaves eliminatorias, combate (karate/kickboxing/wushu), reportes, gestión de usuarios. Se prototipan al inicio del sprint que las implementa (DoR).
- **RN sin pantalla visible:** RN-026 (separación de datos demo y producción) se verifica en CI, no en UI.
