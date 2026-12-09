# 01 — Visión del Proyecto

## Declaración de visión
Para la comunidad universitaria de la UNSCH y el público general, que necesitan saber **qué se juega, dónde, cuándo y cómo va cada escuela**, UNSCH SPORTS es la plataforma oficial de los Juegos Inter Escuelas. Centraliza la programación, los resultados validados, las clasificaciones y el historial. Ofrece una experiencia móvil rápida y confiable incluso en los picos de las finales. Para la organización (FEDUP UNSCH), reemplaza las hojas sueltas y los mensajes dispersos por un flujo de registro → validación → publicación con auditoría.

## Objetivo general
Desarrollar un sistema web integral para gestionar, administrar, seguir y difundir los Juegos Inter Escuelas de la UNSCH. El sistema centraliza la programación, los resultados, las estadísticas, las clasificaciones, el medallero, los reportes y el historial en una plataforma segura, accesible y escalable.

## Objetivos específicos (resumen)
1. Centralizar la información de las 31 escuelas.
2. Digitalizar la programación colectiva e individual.
3. Dar consulta pública de resultados y clasificaciones.
4. Automatizar cálculos según los reglamentos **aprobados**, con reglas configurables y versionadas.
5. Gestionar grupos y eliminatorias.
6. Registrar estadísticas.
7. Generar informes Word y PDF.
8. Facilitar la gestión administrativa.
9. Soportar picos de tráfico sin costo adicional.
10. Preservar el historial entre ediciones.
11. Proteger la integridad y la trazabilidad de los resultados.
12. Operar sobre Cloudflare Free.

## Indicadores de éxito (propuestos, a validar)
| Indicador | Meta preliminar |
|---|---|
| Resultado publicado tras su validación | ≤ 2 min para que sea visible al público |
| Disponibilidad de la consulta pública durante los 8 días | Sin caídas totales; modo degradado con la última instantánea |
| Core Web Vitals móviles (p75) | LCP ≤ 2,5 s · INP ≤ 200 ms · CLS ≤ 0,1 |
| Costo adicional de infraestructura | S/ 0 dentro de las cuotas gratuitas |
| Correcciones de resultados publicados sin registro de auditoría | 0 |

Las metas no son garantías; se confirman con las pruebas de los Sprints 10 y 11.

## Ciclo de vida que cubre el sistema
Etapa previa (configuración, inscripciones, sorteos, programación) → 8 días de competencia → etapa posterior (consolidación, informes, cierre, archivo histórico, preparación de la siguiente edición).
