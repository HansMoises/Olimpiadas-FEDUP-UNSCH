# Spec — Ediciones, escuelas y catálogo deportivo (EP-03, Sprint 4)

## Objetivo
Configurar sin tocar código la edición 2027, las 31 escuelas y las disciplinas con sus ramas, categorías y pruebas, como base para inscripciones, sorteos y programación.

## Modelo
- **Edición**: número, año, nombre, estado (`BORRADOR → ABIERTA → EN_CURSO → CERRADA → ARCHIVADA`), fechas opcionales («por confirmar», PV-01) y 8 jornadas configurables (RN-003…006).
- **Escuela**: código (slug estable derivado del nombre), nombre y `origen` = `APORTADA` (lista del solicitante, pendiente de validación PV-10) u `OFICIAL` (validada). Se desactiva, no se borra.
- **Disciplina** (deporte): `tipo` COLECTIVA/INDIVIDUAL y `tipoEncuentro` (PARTIDO, SERIE, COMBATE, FINAL_CAMPO, EJECUCION).
- **Rama**: VARONES, MUJERES, MIXTO o POR_DEFINIR (cuando el solicitante no la indicó; no se inventa).
- **Categoría**: texto libre configurable (p. ej. «Única»); el reglamento define cuáles existen (PV-05).
- **Prueba**: unidad que otorga medallas dentro de una disciplina+rama (p. ej. «100 m libre»); para colectivas hay una prueba implícita (el torneo). Tipo de marca: TIEMPO, DISTANCIA, PUNTOS o MARCADOR.
- **Competencia** = edición + disciplina + rama + categoría. Es la unidad que se inscribe, sortea y programa; **contiene pruebas**, que son las que otorgan medallas (una implícita en colectivas).

## Datos iniciales
- Las 31 escuelas de `00_Contexto_Maestro.md` §4 con `origen = APORTADA`.
- 7 colectivas (Vóley V/M, Futsal V/M, Básquetbol V/M, Fútbol V) y 8 individuales (Wushu Taolu, Wushu Sanda, Frontón damas, Frontón varones, Kickboxing, Karate, Atletismo, Natación) como competencias de la edición 2027.
- Las pruebas de atletismo y natación **no se precargan**: el organizador las crea desde el panel (son configurables y no oficiales).
- Se cargan con un **seed versionado** (`seeds/catalogo-2027.sql`), no en migraciones (CI lo verifica).

## API (todas auditadas e idempotentes; permisos: `edicion.gestionar`, `catalogo.gestionar`)
- `GET /admin/ediciones`, `PATCH /admin/ediciones/{id}` (estado, fechas; transiciones válidas; edición cerrada = solo lectura, RN-022).
- `GET /admin/escuelas`, `POST /admin/escuelas`, `PATCH /admin/escuelas/{id}` (nombre, activa, origen).
- `GET /admin/catalogo` (disciplinas con ramas, categorías, pruebas y competencias de la edición).
- `POST /admin/competencias/{id}/pruebas` y `PATCH /admin/pruebas/{id}`.

## Criterios de aceptación
- CA1: Una edición CERRADA rechaza cambios (409) y la transición inválida responde 422.
- CA2: Las 31 escuelas aparecen con su origen «Aportada · pendiente de validación».
- CA3: Se puede crear la prueba «200 m pecho» en Natación Mujeres desde la API y aparece en el catálogo.
- CA4: No hay dos escuelas con el mismo código ni dos pruebas iguales en la misma competencia (409).
- CA5: Cada cambio crea un registro de auditoría y repetir la clave no duplica.
- CA6: Un REGISTRADOR no puede modificar el catálogo (403).

## Trazabilidad
EP-03 · RF-004/005 · RN-001/002/003/012/022 · HU-020/021 · CU-06 · ADR-009.
