# Spec — Llaves eliminatorias (EP-11, Sprint 8A)

## Objetivo
Armar y publicar la fase eliminatoria de las competencias por partidos (colectivas y frontón), haciendo avanzar automáticamente a los ganadores con los resultados **validados y publicados**. RF-013: la llave muestra solo las rondas aplicables.

## Restricciones (no inventar reglamento, PV-02/PV-04)
- **Los cruces de la primera ronda los elige la organización.** El sistema no aplica una regla de siembra (1.º A vs 2.º B, etc.); la interfaz muestra las tablas de grupo como referencia.
- El **partido por el tercer puesto** es opcional y lo decide la organización al crear la llave.
- En eliminatoria no hay empate: si el marcador termina igualado, se registra el **desempate** (por ejemplo, penales) como un parcial adicional `[local, visitante]` con ganador. El método de desempate lo fija el reglamento de cada deporte.

## Modelo
- **Llave** por competencia: tamaño 2, 4, 8 o 16 y tercer puesto sí/no.
- **Cruce**: ronda (1 = primera), posición y tipo (`NORMAL` o `TERCER_PUESTO`). El ganador de (r, p) pasa a (r+1, ⌊p/2⌋), como local si p es par y como visitante si es impar. Los perdedores de las semifinales van al tercer puesto.
- **Pase directo (bye):** un cruce de primera ronda con un solo equipo lo hace avanzar sin partido, lo que permite llaves de 6 equipos en un cuadro de 8.
- **Fase** del encuentro según las rondas restantes: `OCTAVOS`, `CUARTOS`, `SEMIFINAL`, `FINAL` o `TERCER_PUESTO`. Los encuentros de la llave son encuentros normales (programación, conflictos, registro, validación y publicación del Sprint 5–6) con `fase` distinta de `GRUPOS`.
- **Sincronización idempotente:** una función pura del dominio deriva el estado de la llave a partir de la primera ronda y de los ganadores publicados. La aplicación crea los encuentros cuando ambos rivales son conocidos y actualiza los rivales de un encuentro sin resultados. Si un encuentro ya tiene resultados y sus rivales cambiarían (por ejemplo, por una corrección), lo marca como **conflicto** y no lo toca.

## API (auditada e idempotente)
- `GET /admin/competencias/{id}/llave` — llave con cruces, encuentros, marcadores y conflictos.
- `POST /admin/competencias/{id}/llave` — crea la llave con los cruces de la primera ronda (`programacion.gestionar`); 409 si ya existe.
- `POST /admin/competencias/{id}/llave/sincronizar` — vuelve a sincronizar (también se ejecuta al validar un resultado de la llave).
- Registro y corrección de resultados: aceptan `desempate`; obligatorio en eliminatoria con marcador igualado y prohibido en grupos.

## Público
La instantánea incluye `llaves` (cruces con fase, rivales y encuentro). Pestaña «Llaves» en «Resultados» con el cuadro por rondas, el marcador, el desempate y el campeón.

## Fuera de alcance
Siembra automática, llaves de combate individuales (se gestionan como hojas del Sprint 7), repechajes y doble eliminación.

## Criterios de aceptación
- CA1: Una llave de 4 crea las 2 semifinales; al publicar ambas, se crea la final (y el tercer puesto si se pidió) con los rivales correctos.
- CA2: Un cruce de primera ronda con un solo equipo lo hace avanzar sin partido.
- CA3: En eliminatoria, un empate sin desempate → 422; con desempate 4–3, avanza el local. En grupos, enviar desempate → 422.
- CA4: Una corrección que cambia al ganador actualiza la ronda siguiente si esta aún no tiene resultados; si ya los tiene, la llave muestra el conflicto.
- CA5: Los partidos de la llave no cuentan en las tablas de grupo.
- CA6: Todo auditado e idempotente; solo `programacion.gestionar` crea la llave.

## Trazabilidad
EP-11 · RF-013 · RN-012/015/016/029/032 · CU-03.
