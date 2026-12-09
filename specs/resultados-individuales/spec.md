# Spec — Resultados individuales: natación, atletismo, combate y ejecución (EP-08/09/10, Sprint 7)

## Objetivo
Registrar, validar y publicar los resultados de las disciplinas individuales (natación, atletismo, karate, kickboxing, wushu sanda y wushu taolu) con la misma garantía que los colectivos: versiones, separación de funciones (RN-032), auditoría e idempotencia. Frontón se juega escuela contra escuela y ya está cubierto por el Sprint 6.

## Restricciones
- **Sin datos personales (Ley 29733, PV-11):** aún no hay inscripciones (Sprint 11). Cada entrada se identifica por su **escuela** y una etiqueta generada «Deportista demostrativo N». Los participantes se guardan con `es_demo = 1` y la interfaz los etiqueta como demostrativos.
- **Sin pruebas ni reglas inventadas (PV-02/PV-05):** las pruebas (por ejemplo «50 m libre», «Salto largo», «-60 kg») se crean desde el Catálogo. El sistema no fija reglamentos: solo ordena marcas y suma asaltos.
- Marcas enteras (RN-027): tiempos en **centésimas de segundo**, distancias en **milímetros**, puntuaciones de ejecución en **centésimas de punto** y viento en **décimas de m/s**. Se registra la **precisión del cronometraje** (MANUAL o ELECTRÓNICA).

## Modelo
- **Hoja** (serie, final o combate) de una prueba: ronda (`SERIE`, `SEMIFINAL`, `FINAL`, `UNICA`), número, sede y hora opcionales (Lima → UTC).
- **Entradas** de la hoja: escuela + participante demostrativo + carril u orden (en combate: 1 = rojo, 2 = azul).
- **Formato** derivado del tipo de encuentro de la disciplina y del tipo de marca de la prueba:
  - `MARCA` (natación, atletismo pista y campo, taolu): por entrada, estado (`NORMAL`, `DNS`, `DNF`, `DQ`, `RET`, RN-034) y marca. En campo (DISTANCIA), los **intentos**: la marca es el mejor intento válido; los nulos se muestran con «X» (HU-061).
  - `COMBATE` (karate, kickboxing, sanda): puntos por asalto de cada esquina, método (`PUNTOS`, `KO`, `DESCALIFICACION`, `ABANDONO`, `DECISION`) y ganador. Con `PUNTOS` el ganador se calcula (más puntos totales; si empatan, se exige `DECISION`); con los demás métodos se declara.
- **Clasificación** calculada en el dominio: TIEMPO ascendente; DISTANCIA y PUNTOS descendentes; las marcas iguales comparten posición; las entradas sin estado NORMAL van al final, sin posición.
- **Resultado individual versionado** con la misma máquina de estados del Sprint 6.

## API (auditada e idempotente)
- `GET/POST /admin/pruebas/{id}/hojas` — lista y crea hojas (`programacion.gestionar`).
- `PUT /admin/hojas/{id}/entradas` — fija las entradas por escuela y genera los participantes demostrativos.
- `POST /admin/hojas/{id}/resultados` — registra una versión (`resultado.registrar` con alcance de disciplina).
- `POST /admin/resultados-individuales/{id}/validar | rechazar | corregir` — igual que los colectivos; validar publica la instantánea.
- `GET /admin/resultados-individuales` — cola de validación (la página «Validación» muestra ambas colas).

## Público
La instantánea incluye `individuales`: por prueba, sus hojas publicadas con la clasificación (posición, escuela, etiqueta, estado, marca formateable, intentos) o el combate (asaltos, método y ganador). La página «Resultados» tiene las pestañas «Colectivos» e «Individuales».

## Fuera de alcance
Récords (RN-028, Sprint 9), medallero y puntaje por escuela (PV-03, Sprint 9), parciales por tramo y relevos de natación, progresión automática de series a finales, conflictos de horario de hojas, llaves de combate (Sprint 8) y datos reales de deportistas (Sprint 11).

## Criterios de aceptación
- CA1: Una serie de natación con tiempos se clasifica de menor a mayor tiempo; un DQ queda al final sin posición ni marca (HU-060).
- CA2: Un estado distinto de NORMAL con marca, o NORMAL sin marca, se rechaza (422).
- CA3: En salto largo, la marca es el mejor intento válido y los nulos se conservan como «X» (HU-061).
- CA4: Un combate por puntos 2 asaltos a 1 se resuelve; un empate a puntos sin `DECISION` se rechaza; con `KO` se acepta el ganador declarado (HU-062).
- CA5: Quien registró no puede validar (403); otro validador publica y la instantánea incluye la clasificación.
- CA6: Corregir crea una versión nueva; al validarla, la anterior queda CORREGIDO.
- CA7: Ningún dato personal en la instantánea; participantes con `es_demo = 1`; todo auditado e idempotente.

## Trazabilidad
EP-08/09/10 · RF-014/015/016/029 · RN-015/016/021/027/029/032/034 · HU-060/061/062 · CU-10/11/13 · P05/P06/P11.
