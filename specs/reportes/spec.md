# Spec — Reportes institucionales Word y PDF (EP-13, Sprint 9)

## Objetivo
Emitir los 26 reportes del encargo (§43) en Word (`.docx`, editable) y PDF (A4, imprimible), generados **en el navegador** (ADR-006: `docx`, `jsPDF` + `jspdf-autotable`, MIT) para no consumir CPU de Workers.

## Fuente de datos (solo datos autorizados)
- La **instantánea publicada** (resultados validados y publicados, RN-018). El reporte indica la versión de datos usada (RN-024).
- El *Informe de incidencias* usa además la **auditoría** (reprogramaciones, rechazos y correcciones), que exige `auditoria.ver`.
- Cada emisión se **registra en el servidor** (`POST /admin/reportes/emisiones`, permiso `reporte.generar`, auditada), que devuelve el **código de emisión** y el responsable que aparecen en el documento.

## Formato institucional
Encabezado con el escudo UNSCH y el logo FEDUP (archivos actuales; los vectoriales oficiales quedan pendientes, PV-07/08), «Universidad Nacional de San Cristóbal de Huamanga», «Vicerrectorado Académico», «Dirección de Bienestar Universitario» y «18° Juegos Inter Escuelas 2027 FEDUP UNSCH». Además:
- título, edición, fecha de emisión (hora de Lima), filtros aplicados y versión de datos;
- tablas con encabezado guindo, gráficos de barras cuando corresponda (medallero y clasificación) y numeración «Página X de Y»;
- responsable de emisión y código.
- **Oficial / informativo:** los informes oficiales llevan la leyenda «Documento oficial» y **espacios de firma** con la línea «Espacio para firma» (nunca firmas simuladas). Las exportaciones informativas llevan «Exportación informativa — no constituye documento oficial».
- **Datos demostrativos:** si la instantánea es demostrativa, todas las páginas lo indican.

## Catálogo (26)
| # | Reporte | Tipo | Filtro |
|---|---|---|---|
| 1 | Programación general de los ocho días | Informativo | — |
| 2 | Programación diaria | Informativo | Fecha |
| 3 | Programación por escuela | Informativo | Escuela |
| 4 | Programación por disciplina | Informativo | Competencia |
| 5 | Programación por sede | Informativo | Sede |
| 6 | Fixture deportivo | Informativo | Competencia (opcional) |
| 7 | Fase de grupos | Informativo | Competencia (opcional) |
| 8 | Tablas de posiciones | Oficial | Competencia (opcional) |
| 9 | Llaves eliminatorias | Oficial | Competencia (opcional) |
| 10 | Resultados colectivos | Oficial | Competencia (opcional) |
| 11 | Resultados individuales | Oficial | Competencia (opcional) |
| 12 | Resultados de natación | Oficial | — |
| 13 | Resultados de atletismo | Oficial | — |
| 14 | Resultados de deportes de combate | Oficial | — |
| 15 | Clasificación general | Oficial | — (solo con regla aprobada, RN-019) |
| 16 | Medallero | Oficial | — |
| 17 | Campeones por disciplina | Oficial | — |
| 18 | Mejores deportistas | Informativo | — (participantes demostrativos hasta el Sprint 11) |
| 19 | Ranking de nadadores | Informativo | — |
| 20 | Ranking de atletas | Informativo | — |
| 21 | Informe por escuela | Oficial | Escuela |
| 22 | Informe de participación | Oficial | — |
| 23 | Informe de incidencias | Oficial | — (auditoría) |
| 24 | Informe de premiación | Oficial | — |
| 25 | Informe de clausura | Oficial | — |
| 26 | Informe final de las olimpiadas | Oficial | — |

Cuando un reporte no tiene datos todavía, el documento lo dice explícitamente («Sin resultados publicados para este reporte») en lugar de inventar contenido.

## Arquitectura
`apps/web/src/reportes/`: `modelo.ts` (documento neutro: títulos, párrafos, avisos, tablas, barras y firmas) → `catalogo.ts` (26 constructores puros `DatosPublicos → Documento`) → `word.ts` / `pdf.ts` (renderizadores con encabezado y pie institucionales; importación diferida para no pesar en el sitio público).

## Criterios de aceptación
- CA1: Los 26 reportes se construyen en Word y PDF con encabezado institucional, código, responsable, versión de datos y numeración.
- CA2: Los oficiales llevan espacios de firma rotulados; los informativos, la leyenda de no oficial.
- CA3: Clasificación general sin regla aprobada → el documento indica «Pendiente de aprobación del reglamento» y no muestra puntajes.
- CA4: Los filtros (fecha, escuela, competencia, sede) se aplican y aparecen en el documento.
- CA5: Con instantánea demostrativa, el documento lo indica.
- CA6: La emisión queda auditada con su código; sin `reporte.generar` → 403.
- CA7: Las librerías se cargan solo al generar (no aumentan el paquete público).

## Trazabilidad
EP-13 · RF-031 · RN-018/019/024 · HU-080 · CU-14 · ADR-006.
