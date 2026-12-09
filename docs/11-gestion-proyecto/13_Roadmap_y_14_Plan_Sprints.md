# 13/14 — Roadmap y plan de sprints (preliminar)

> Sprints de **2 semanas**. El calendario absoluto depende de la fecha de inauguración (PV-01). Regla: **producción estable al menos 4 semanas antes del Día 1** para la carga de datos reales, la capacitación y un ensayo general.
> Si el Sprint 1 empieza el 2026-12-14, el Sprint 12 terminaría hacia la **2.ª quincena de junio de 2027**. Si la inauguración es antes de agosto de 2027, hay que recortar alcance (Could y parte de Should) o paralelizar.

## Fases y hitos

| Fase | Sprints | Hito | Criterio de salida |
|---|---|---|---|
| Descubrimiento | 0–1 | H1: alcance, arquitectura y prototipos aprobados | ADR-001/002/004 aprobados; pantallas clave en Stitch validadas |
| Base técnica | 2–3 | H2: esqueleto desplegado en staging con autenticación y RBAC | CI verde; verificaciones de caché (doc 30 §5) superadas |
| Núcleo deportivo | 4–7 | H3: **MVP de competencia**: programación, resultados y publicación pública | Flujo de registro → validación → publicación E2E para todos los deportes |
| Consolidación | 8–11 | H4: clasificación, medallero, reportes, PWA e inscripciones | 26 reportes; modo degradado probado |
| Calidad y salida | 12–13 | H5: producción | Pruebas de carga, seguridad y accesibilidad aprobadas; DNS autorizado |
| Operación | 14 | H6: edición 2027 operada y cerrada | Informe final; respaldo; edición archivada |

## Plan de sprints

| Sprint | Objetivo | Entregables principales | Dependencias |
|---|---|---|---|
| 0 | Preparación y análisis | Este conjunto de documentos | — |
| 1 | Prototipado y arquitectura | Pantallas Stitch prioritarias (programación, resultados, encuentro, natación, atletismo, clasificación, medallero, admin y registro de resultados; móvil 390); diagramas C4, ER y despliegue; modelo de dominio | Aprobación del Sprint 0 |
| 2 | Fundamentos | Monorepo, Vite + React, Hono Worker, D1 local con Drizzle y migraciones, tokens de diseño, CI (lint, types, test), `.vscode`; **verificaciones de caché y cuota** | Sesión `cf` (PV-15), decisión de repositorio (PV-18) |
| 3 | Seguridad y administración | Identidad (ADR-004), RBAC, matriz de permisos, auditoría, dashboard | PV-17 |
| 4 | Catálogo y portada | Ediciones, 31 escuelas, disciplinas, categorías y pruebas (hecho); **portada pública fiel a «Pantalla 01 — Inicio»** con datos demostrativos | — |
| 5 | Programación y grupos | Sorteo reproducible, grupos, fixture, sedes, conflictos, reprogramación y **publicación de instantáneas** | PV-06 (o datos demostrativos) |
| 6 | Resultados colectivos | Formularios por deporte, validación, publicación, tablas de grupo y portal de resultados | PV-04 |
| 7 | Resultados individuales | Combate, frontón, karate, wushu, natación y atletismo (con deportistas demostrativos) | PV-05 |
| 8 | Clasificaciones | Medallero, clasificación general (con la regla aprobada), eliminatorias, estadísticas y récords | PV-03 |
| 9 | Reportes | Plantilla institucional A4 y 26 reportes Word/PDF | PV-07/08 |
| 10 | Optimización y PWA | Service worker, modo degradado, polling adaptativo, imágenes y monitoreo de cuotas | — |
| 11 | **Inscripciones** | Delegaciones, deportistas y equipos; consentimiento (Ley 29733); carga de datos reales y reemplazo de los demostrativos | PV-09, PV-12 |
| 12 | Pruebas integrales | E2E Playwright, axe, seguridad, k6 en staging, recuperación | — |
| 13 | Despliegue | Staging, DNS (con autorización), producción, smoke tests y capacitación | Autorización de DNS y despliegue |
| 14 | Operación | Soporte durante los 8 días, respaldos diarios, cierre y archivo | Evento |

### Replanificación (2026-12-09, decisión del solicitante)
- **Inscripciones al final (Sprint 11):** todavía no hay estudiantes registrados; se inscribirán cuando se acerque el evento. Hasta entonces, las colectivas compiten como **equipos por escuela** (no requieren datos personales) y las individuales usan **deportistas demostrativos** etiquetados.
- Los datos personales a registrar (PV-09) se deciden en el Sprint 11.
- La portada pública toma como base «Pantalla 01 — Inicio», preferida por el solicitante.
- Efecto en el calendario: +1 sprint (14 en total). Con inicio el 2026-12-14, producción hacia **julio de 2027**; se ajusta cuando se conozca la fecha de inauguración (PV-01).

Ceremonias por sprint: Planning (inicio), Review con el solicitante (fin), Retrospectiva breve registrada en `50_Progreso_Proyecto.md`.
