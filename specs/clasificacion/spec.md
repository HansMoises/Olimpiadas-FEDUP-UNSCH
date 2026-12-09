# Spec — Medallero, clasificación general, mejores marcas y estadísticas (EP-12, Sprint 8B)

## Objetivo
Calcular a partir de los **resultados publicados** (RN-018) el medallero, la clasificación general por puntaje, las mejores marcas de la edición y estadísticas por escuela. Se publica todo en la instantánea, sin consultas a D1 por visita.

## Restricciones (PV-03, PV-10, RN-019)
- **La fórmula de puntaje no se inventa.** La regla de clasificación (puntos por puesto en colectivas e individuales) **empieza vacía**: la organización la llena con la fórmula de FEDUP. Queda en estado `PROPUESTA` y la **clasificación general no se publica** hasta que un administrador la marque como `APROBADA` (HU-070 CA1). Entonces la página muestra «Pendiente de aprobación del reglamento».
- **El bronce sin partido por el tercer puesto** también lo define la regla: `AMBOS_SEMIFINALISTAS` o `NINGUNO`. Mientras no se defina, esas competencias no entregan bronce y se marcan como pendientes.
- **Los récords históricos no se inventan (PV-10).** Se publican las **mejores marcas de la edición 2027** por prueba, con la etiqueta «Por validar» (HU-072 CA1), su cronometraje y su viento.
- Las estadísticas de deportistas esperan las inscripciones (Sprint 11). En este sprint son por escuela: partidos jugados, ganados, empatados y perdidos, goles o puntos a favor y en contra, y medallas.

## Origen de los puestos (función pura sobre la instantánea)
- **Llave colectiva**: 1.º el campeón y 2.º el finalista. Con tercer puesto: 3.º su ganador y 4.º su perdedor. Sin tercer puesto: los dos semifinalistas perdedores son 3.º si la regla dice `AMBOS_SEMIFINALISTAS`.
- **Hojas individuales** de ronda `FINAL` o `UNICA` (marcas): las posiciones de la hoja; los empates comparten puesto.
- **Combate** en hoja `FINAL`: 1.º el ganador y 2.º el perdedor (los bronces de combate esperan las llaves de combate).
- Medallas: puesto 1 = oro, 2 = plata, 3 = bronce. El medallero ordena por oros, platas y bronces; las escuelas con las mismas medallas comparten posición.

## API
- `GET /admin/clasificacion/{edicion}` — regla vigente y vista previa (medallero y clasificación calculados con los resultados publicados), aunque la regla no esté aprobada.
- `PUT /admin/clasificacion/{edicion}/regla` — nueva versión `PROPUESTA` de la regla (`edicion.gestionar`, con motivo).
- `POST /admin/clasificacion/{edicion}/aprobar` — marca la versión vigente como `APROBADA` (solo ADMIN, `usuario.gestionar`; con motivo: «Aprobada por FEDUP en el acta …»). Después vuelve a publicar.

## Público
La instantánea suma `medallero`, `podios`, `clasificacion` (null si la regla no está aprobada, con `reglaClasificacion: 'SIN_REGLA' | 'PROPUESTA' | 'APROBADA'`), `mejoresMarcas` y `estadisticas`. Páginas: «Medallero» (podios por competencia y tabla) y «Clasificación» (general o aviso, mejores marcas y estadísticas por escuela).

## Criterios de aceptación
- CA1: Final 2–1 y tercer puesto publicados → oro, plata y bronce correctos; sin tercer puesto y regla `NINGUNO`, no hay bronce.
- CA2: Final de natación con empate en el 2.º puesto → dos platas y el siguiente bronce no se asigna (posición 4).
- CA3: El medallero ordena por oros, platas y bronces, y los empates comparten posición.
- CA4: Sin regla aprobada, `clasificacion` es null en la instantánea; al aprobarla se publica con los puntos configurados.
- CA5: Solo cuentan los resultados publicados; un resultado pendiente no da medalla.
- CA6: La mejor marca por prueba respeta el sentido (menor tiempo, mayor distancia o puntos) y lleva «por validar».
- CA7: Regla versionada y auditada; solo ADMIN aprueba.

## Trazabilidad
EP-12 · RF-017/018/019/021 · RN-017/018/019/023/028 · HU-070/071/072 · P07/P08.
