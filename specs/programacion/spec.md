# Spec — Programación, sorteo, fixture y publicación (EP-05/EP-06, Sprint 5)

## Objetivo
Pasar de una competencia configurada a una programación publicada que el público consulta sin invocar la API por visita.

## Alcance
1. **Participación** (colectivas): qué escuelas juegan cada competencia (equipo por escuela; sin datos personales). Editable solo antes del sorteo.
2. **Sorteo reproducible** (RF-007, RN-033): semilla + algoritmo versionado `fisher-yates-mulberry32-v1` → reparto en N grupos. Se guardan semilla, participantes, resultado, autor y fecha. Repetir con la misma semilla da el mismo resultado. Un sorteo por competencia.
3. **Fixture** (RF-010): todos contra todos por grupo (método del círculo), generado con el sorteo; encuentros sin fecha ni sede.
4. **Programar y reprogramar** (RF-009, RN-011): asignar sede, inicio (hora de Lima, guardada en UTC, RN-036) y duración. Se rechaza (409 con la lista) si hay choque de **sede**, de **escuela** o si no se respeta el **descanso mínimo** (60 min por defecto, configurable). Reprogramar exige motivo y marca el encuentro como REPROGRAMADO.
5. **Publicación** (RF-036, ADR-002): `POST /admin/publicaciones` genera `datos.vN.json` (inmutable) y luego `manifest.json` en R2, validados con Zod, sin datos personales (RN-030), con fecha de publicación (RN-025).
6. **Lectura pública**: el portal lee el manifiesto cada 45 s (pestaña visible) y descarga solo versiones nuevas.
   - **Provisional en staging:** `GET /publico/*` del Worker sirve los objetos de R2 con caché, hasta que se autorice el dominio propio del bucket (verificación 2, doc 30). Documentado como deuda.
7. **Web**: panel «Programación» (participantes, sorteo, fixture, programar, publicar) y página pública «Programación» (P03 v2) con filtros por día, disciplina, escuela y sede.

## Criterios de aceptación
- CA1: El mismo sorteo con la misma semilla produce los mismos grupos (prueba de determinismo); con otra semilla, otro reparto.
- CA2: Para n equipos, el fixture tiene n(n−1)/2 encuentros y cada pareja juega una vez.
- CA3: Programar dos encuentros en la misma sede y hora → 409 con el conflicto; lo mismo para una escuela en dos encuentros a la vez o sin descanso mínimo.
- CA4: No se puede cambiar la participación ni repetir el sorteo de una competencia ya sorteada (409).
- CA5: Publicar crea la versión N+1; el manifiesto apunta a ella; el JSON público no contiene correos ni identificadores de usuarios.
- CA6: La página pública muestra los encuentros publicados con estado (texto + icono) y hora de Lima.
- CA7: Todo cambio queda auditado e idempotente.

## Trazabilidad
EP-05/EP-06 · RF-007/009/010/036 · RN-011/025/030/033/036 · HU-030/031/032/040/042 · CU-08/09/12 · P03 v2.
