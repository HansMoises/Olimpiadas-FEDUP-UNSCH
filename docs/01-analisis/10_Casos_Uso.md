# 10 — Casos de uso (Sprint 1)

## 1. Actores
| Actor | Tipo | Descripción |
|---|---|---|
| Visitante | Primario, anónimo | Consulta el portal público sin autenticarse (RN-020) |
| Administrador general | Primario | Configura ediciones, usuarios y roles |
| Organizador | Primario | Programación, sedes, publicación, reportes |
| Coordinador de disciplina | Primario | Sorteos, fixture y reglas de su disciplina |
| Delegado de escuela | Primario | Inscripciones de su escuela |
| Resp. de resultados | Primario | Registra resultados |
| Resp. de validación | Primario | Valida, rechaza, publica y corrige |
| Resp. de comunicaciones | Primario | Noticias y comunicados |
| Generador de instantáneas | Secundario (sistema) | Publica JSON versionados en R2/Static Assets |
| Cloudflare Access / Turnstile | Secundario (externo) | Identidad y anti-bots |

## 2. Diagrama

```mermaid
flowchart LR
  V([Visitante])
  AD([Administrador general])
  OR([Organizador])
  CD([Coordinador de disciplina])
  DE([Delegado de escuela])
  RR([Resp. resultados])
  RV([Resp. validación])
  RC([Resp. comunicaciones])
  GI[[Generador de instantáneas]]

  subgraph Portal público
    CU01(CU-01 Consultar portada y en vivo)
    CU02(CU-02 Consultar programación)
    CU03(CU-03 Consultar resultados y detalle)
    CU04(CU-04 Consultar clasificación y medallero)
  end
  subgraph Panel administrativo
    CU05(CU-05 Iniciar sesión con MFA)
    CU06(CU-06 Gestionar edición y catálogo)
    CU07(CU-07 Inscribir deportistas y equipos)
    CU08(CU-08 Ejecutar sorteo)
    CU09(CU-09 Generar fixture y programar)
    CU10(CU-10 Registrar resultado)
    CU11(CU-11 Validar o rechazar resultado)
    CU12(CU-12 Publicar instantánea)
    CU13(CU-13 Corregir o anular resultado)
    CU14(CU-14 Generar reportes)
    CU15(CU-15 Gestionar usuarios y roles)
    CU16(CU-16 Publicar comunicado)
  end

  V --- CU01 & CU02 & CU03 & CU04
  AD --- CU05 & CU06 & CU15
  OR --- CU05 & CU09 & CU14
  CD --- CU05 & CU08 & CU09
  DE --- CU05 & CU07
  RR --- CU05 & CU10
  RV --- CU05 & CU11 & CU13
  RC --- CU05 & CU16
  CU11 -. include .-> CU12
  CU13 -. include .-> CU12
  CU16 -. include .-> CU12
  CU12 --- GI
```

## 3. Especificaciones de los casos críticos

### CU-10 Registrar resultado
| Campo | Detalle |
|---|---|
| Actor | Resp. de resultados |
| Precondiciones | Sesión activa; rol con alcance sobre la disciplina; encuentro programado y no anulado |
| Postcondición | Resultado en `BORRADOR` o `PENDIENTE`, versión nueva, auditado |
| Trazabilidad | RF-012/014/015/016/029 · RN-027/029/034 · HU-002/060/061/062 · P11 |

**Flujo principal**
1. El actor abre el encuentro desde «Resultados».
2. El sistema muestra el formulario adecuado al `tipo` (PARTIDO, SERIE, COMBATE, FINAL_CAMPO, EJECUCION).
3. El actor captura los parciales y eventos (goles, tarjetas, tiempos, intentos).
4. El sistema valida en línea: enteros no negativos, total derivado y estados de participación coherentes.
5. El actor pulsa «Enviar a validación» con una clave de idempotencia.
6. El sistema guarda la versión, cambia el estado a `PENDIENTE` y audita.

**Flujos alternativos**
- 4a. Datos inválidos: el sistema marca el campo con un mensaje de texto e icono, y no envía.
- 5a. Reenvío con la misma clave: el sistema devuelve el resultado ya creado, sin duplicar.
- 5b. «Guardar borrador»: estado `BORRADOR`, sin notificar al validador.
- E1. Encuentro de una edición cerrada: operación rechazada (RN-022).

### CU-11 Validar o rechazar resultado
| Campo | Detalle |
|---|---|
| Actor | Resp. de validación (con MFA) |
| Precondiciones | Resultado `PENDIENTE`; el actor **no** es quien lo registró (RN-032) |
| Postcondición | `VALIDADO` (y luego `PUBLICADO`) o `RECHAZADO` con motivo |
| Trazabilidad | RF-030 · RN-014/032 · HU-003 · P10, P11 |

**Flujo principal**
1. El actor abre un resultado desde «Resultados por validar».
2. El sistema muestra la versión, quién la registró y las diferencias con la versión anterior.
3. El actor pulsa «Validar y publicar».
4. El sistema verifica el RBAC y RN-032, cambia a `VALIDADO → PUBLICADO` y audita.
5. Se incluye CU-12.

**Alternativos**
- 3a. «Rechazar»: motivo obligatorio; estado `RECHAZADO`; se notifica al registrador.
- 4a. El actor es el registrador: el sistema bloquea con el mensaje «Quien registra no puede validar este resultado».

### CU-12 Publicar instantánea
| Campo | Detalle |
|---|---|
| Actor | Generador de instantáneas (disparado por CU-11/13/16 o manualmente por el Organizador) |
| Postcondición | `datos.vN.json` escrito; `manifest.json` apunta a N |
| Trazabilidad | RF-036 · RN-025/030 · HU-042 · ADR-002 · doc 30 |

**Flujo principal**
1. Lee las vistas públicas de D1 (solo datos publicables y sin datos privados).
2. Serializa según `packages/contracts` y valida con Zod.
3. Escribe `datos.vN.json` (inmutable, caché larga).
4. Escribe `manifest.json` (TTL corto) con N y la fecha.
5. Registra `InstantaneaPublicada` en la auditoría.

**Alternativos**
- 3a. Falla de escritura: no se toca el manifiesto; se reintenta y se alerta en Monitoreo.
- 2a. La validación del esquema falla: se aborta y se alerta; el público sigue con la versión N-1.

### CU-13 Corregir o anular resultado
- Precondición: resultado `PUBLICADO`; autorización del rol de validación.
- Corregir crea una versión nueva en `PENDIENTE`, con motivo (RN-015/016); el público ve la versión vigente marcada «en revisión».
- Anular exige motivo; el resultado se excluye de estadísticas, clasificación y medallero (RN-023), y se incluye CU-12.

### CU-08 Ejecutar sorteo
- El coordinador selecciona la competencia y los participantes inscritos; el sistema genera o recibe la semilla, ejecuta el algoritmo versionado, guarda la evidencia y permite reproducirlo (RN-033).

### CU-09 Generar fixture y programar
- Entrada: formato de la regla, participantes, sedes y franjas. El sistema propone encuentros y lista los conflictos (RN-011). Publicar la programación requiere cero conflictos o resoluciones auditadas.

### CU-01 a CU-04 (consultas públicas)
- Se sirven desde instantáneas en CDN. No crean sesión, no tocan D1 y muestran «Actualizado hace X» (RN-025). Si no hay red, el modo degradado usa la última instantánea en caché (PWA).
