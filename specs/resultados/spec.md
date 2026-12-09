# Spec — Resultados colectivos, validación y tablas de grupo (EP-07, Sprint 6)

## Objetivo
Registrar el marcador de los partidos colectivos y de frontón, validarlo con separación de funciones, publicarlo y calcular las tablas de grupo.

## Modelo
- **Formato de marcador** por disciplina (en la regla versionada):
  - `GOLES` (Fútbol, Futsal): parciales por tiempo; el total es la suma; empate según la regla.
  - `PUNTOS` (Básquetbol): parciales por cuarto; sin empate.
  - `SETS` (Vóley, Frontón): cada parcial es un set; no hay sets empatados; gana quien gana más sets.
- **Resultado versionado** (RN-015): cada registro o corrección es una versión nueva; la máquina de estados del dominio decide las transiciones (BORRADOR → PENDIENTE → VALIDADO → PUBLICADO; RECHAZADO; CORREGIDO).
- **Regla de competición** (RN-012/013): puntos por victoria/empate/derrota, si se permite empate y orden de desempate. Estado `PROPUESTA` hasta que FEDUP la apruebe (PV-04); mientras tanto, la tabla pública muestra el aviso «Reglas de puntuación pendientes de validación».

## API (auditada e idempotente)
- `POST /admin/encuentros/{id}/resultados` — registra una versión (`enviar: true` → PENDIENTE). Permiso `resultado.registrar` con alcance de disciplina. Solo encuentros programados.
- `POST /admin/resultados/{id}/validar` — VALIDADO → PUBLICADO, encuentro FINALIZADO y **publica la instantánea** (CU-11 incluye CU-12). Bloquea al autor (RN-032).
- `POST /admin/resultados/{id}/rechazar` — con motivo.
- `POST /admin/resultados/{id}/corregir` — sobre un PUBLICADO: crea versión PENDIENTE; la publicada sigue vigente hasta que la nueva se valide (entonces pasa a CORREGIDO).
- `GET /admin/resultados?estado=PENDIENTE` — cola de validación; el KPI del panel usa este conteo.

## Público
- La instantánea incluye el marcador publicado de cada encuentro y las **tablas de grupo** calculadas en el dominio.
- Página «Resultados» (en vivo / finalizados y tablas) y marcador en la Programación.

## Fuera de alcance
W.O. (RN-035, PV), eliminatorias (Sprint 8), estadísticas de jugadores (no hay inscripciones hasta el Sprint 11).

## Criterios de aceptación
- CA1: Vóley 3–1 en sets válidos se acepta; un set empatado o 2–2 se rechaza (422).
- CA2: Fútbol 1–1 se acepta solo si la regla permite empate.
- CA3: Quien registró no puede validar (403/422 con mensaje RN-032); otro validador sí, y el encuentro queda FINALIZADO.
- CA4: Validar publica una nueva instantánea con el marcador y la tabla actualizada.
- CA5: La tabla ordena por puntos, diferencia, a favor y enfrentamiento directo.
- CA6: Corregir crea una versión nueva sin borrar la anterior; al validarla, la anterior queda CORREGIDO.
- CA7: Todo cambio auditado e idempotente; registrador sin alcance sobre la disciplina → 403.

## Trazabilidad
EP-07 · RF-008/011/012/029/030 · RN-012/013/014/015/016/017/018/029/032 · HU-002/003/050/051 · CU-10/11/13 · P02/P04/P11.
