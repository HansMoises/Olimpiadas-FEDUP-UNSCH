# 12 — Product Backlog preliminar

Priorización MoSCoW (a revisar con el solicitante). Estimación en puntos de historia (Fibonacci), solo relativa. HU = historia de usuario; se detallan en `09_Historias_Usuario.md` al refinar cada épica.

## Épicas

| Épica | Descripción | RF | Prio | Pts | Sprint |
|---|---|---|---|---|---|
| EP-01 | Fundamentos: monorepo, CI, D1 local, design tokens, layout público y admin | — | M | 21 | 2 |
| EP-02 | Identidad, RBAC, auditoría y dashboard administrativo | RF-027/028/032/033 | M | 34 | 3 |
| EP-03 | Ediciones, escuelas, disciplinas, categorías y pruebas configurables | RF-004/005 | M | 21 | 4 |
| EP-04 | Inscripciones: delegaciones, deportistas y equipos | RF-006 | M | 21 | 4 |
| EP-05 | Sorteos, grupos, fixture, sedes, conflictos y reprogramación | RF-007/008/010 | M | 34 | 5 |
| EP-06 | Publicación de instantáneas y portal público base (inicio, programación, escuelas, disciplinas) | RF-001/002/003/009/036 | M | 34 | 5–6 |
| EP-07 | Resultados colectivos con validación y publicación (fútbol, futsal, vóley, básquet) | RF-011/012/029/030 | M | 34 | 6 |
| EP-08 | Resultados individuales: combate, frontón, karate, wushu | RF-014 | M | 21 | 7 |
| EP-09 | Centro de natación | RF-015 | M | 21 | 7 |
| EP-10 | Centro de atletismo | RF-016 | M | 21 | 7 |
| EP-11 | Clasificación general, medallero y eliminatorias | RF-013/017/018 | M | 21 | 8 |
| EP-12 | Estadísticas, rankings y récords | RF-019/021 | S | 21 | 8 |
| EP-13 | Reportes Word y PDF (26 reportes) | RF-031 | M | 34 | 9 |
| EP-14 | PWA, modo degradado y optimización | RNF-001/004 | S | 21 | 10 |
| EP-15 | Contenidos: noticias, reglamentos, sedes, historial, perfiles | RF-020/022/023/024/026 | S | 21 | 8–10 |
| EP-16 | Monitoreo operativo y alertas de cuota | RF-035 | S | 8 | 10 |
| EP-17 | Pruebas integrales: E2E, seguridad, carga y accesibilidad | RNF | M | 21 | 11 |
| EP-18 | Despliegue: staging, DNS, producción y capacitación | — | M | 13 | 12 |
| EP-19 | Innovación: favoritos, calendario personal, comparadores, tarjetas compartibles, QR, notificaciones push | RF-034/037 | C | 21 | Si hay capacidad |
| EP-20 | Galería multimedia | RF-025 | C | 8 | Si hay capacidad |

## Historias iniciales de ejemplo (formato)

- **HU-001** (EP-06, M): *Como estudiante en la tribuna, quiero ver los encuentros en curso y el marcador actualizado sin registrarme, para seguir a mi escuela desde el celular.*
  - CA1: El marcador muestra el estado (EN VIVO/FINALIZADO/REPROGRAMADO) con texto, no solo con color.
  - CA2: Se muestra «Actualizado hace X s» y se refresca solo cada 30–60 s mientras la pestaña está activa.
  - CA3: Sin conexión, se muestra la última información descargada con el aviso «datos desactualizados».
- **HU-002** (EP-07, M): *Como responsable de resultados, quiero registrar el marcador final de un partido de futsal, para enviarlo a validación.*
  - CA1: Se rechazan marcadores negativos o en un encuentro no programado.
  - CA2: El reenvío con la misma clave de idempotencia no duplica el resultado.
  - CA3: Queda en estado «Pendiente de validación» y se audita.
- **HU-003** (EP-07, M): *Como responsable de validación, quiero aprobar o rechazar un resultado con un motivo, para garantizar su exactitud antes de publicarlo.*
  - CA1: No puedo validar un resultado que yo registré (RN-032).
  - CA2: Al validarlo y publicarlo se regenera la instantánea y el público lo ve en ≤ 2 min (meta).

## Definition of Ready (DoR)
Historia con valor claro, criterios de aceptación verificables, reglas RN referenciadas, dependencias resueltas o datos demostrativos definidos, diseño de Stitch disponible si es una pantalla, y estimación hecha.

## Definition of Done (DoD)
Spec, plan, tasks y checklist actualizados; código tipado y revisado; pruebas unitarias e integración en verde (algoritmos ≥ 90 % de cobertura); sin violaciones críticas de axe; responsive en 390, 768 y 1440; permisos validados en el backend; auditoría cuando aplique; documentación y progreso actualizados; CI en verde. **No se declara terminado sin ejecutar las pruebas.**
