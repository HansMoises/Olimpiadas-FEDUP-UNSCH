# 16 — Modelo de dominio (Sprint 1)

> Base: `15_Arquitectura_Software.md` (módulos y capas), `17_Modelo_Datos.md` (persistencia) y `08_Reglas_Negocio.md` (RN).
> El dominio vive en `packages/domain` y **no depende** de Cloudflare, Hono ni Drizzle. Las reglas marcadas **PV** quedan como puntos de extensión configurables; no se codifican valores oficiales hasta que se validen.

## 1. Contextos delimitados

| Contexto | Responsabilidad | Agregados raíz | Publica (eventos) | Consume |
|---|---|---|---|---|
| **Ediciones** | Ciclo de vida de cada edición y su calendario de días | `Edicion` | `EdicionAbierta`, `EdicionCerrada` | — |
| **Participantes** | Escuelas, deportistas, equipos e inscripciones | `Escuela`, `Deportista`, `Inscripcion` | `InscripcionAceptada`, `InscripcionAnulada` | Ediciones |
| **Competencias** | Disciplinas, pruebas, categorías, reglas versionadas, fases, grupos, sorteos, fixture, sedes y programación | `Competencia`, `Sorteo`, `Sede` | `SorteoEjecutado`, `EncuentroProgramado`, `EncuentroReprogramado` | Participantes |
| **Resultados** | Registro, validación, publicación y corrección de resultados de cualquier tipo | `Encuentro` (con su `Resultado` versionado) | `ResultadoRegistrado`, `ResultadoValidado`, `ResultadoRechazado`, `ResultadoPublicado`, `ResultadoCorregido`, `ResultadoAnulado` | Competencias |
| **Clasificación** | Tablas de grupo, desempates, medallero, puntaje general y récords (cálculos puros, sin estado propio) | — (servicios de dominio) | `ClasificacionRecalculada` | Resultados |
| **Publicación** | Instantáneas JSON versionadas y manifiesto | `Instantanea` | `InstantaneaPublicada` | Resultados, Competencias, Contenidos |
| **Contenidos** | Noticias, comunicados, reglamentos y galería | `Noticia`, `Reglamento` | `ComunicadoPublicado` | — |
| **Identidad** | Usuarios, roles con alcance, sesiones y auditoría | `Usuario` | — | todos (autorización y auditoría) |
| **Reportes** | Generación de Word y PDF en el navegador a partir de contratos | — | — | Publicación y API admin |

```mermaid
flowchart LR
  ED[Ediciones] --> PA[Participantes]
  PA --> CO[Competencias]
  CO --> RE[Resultados]
  RE --> CL[Clasificación]
  RE --> PU[Publicación]
  CL --> PU
  CO --> PU
  CN[Contenidos] --> PU
  ID[Identidad] -. autoriza y audita .-> PA & CO & RE & CN & PU
  PU --> PUB((Público))
  PU --> RP[Reportes]
```

## 2. Objetos de valor

| Objeto de valor | Representación | Invariantes |
|---|---|---|
| `TiempoCentesimas` | entero ≥ 0 | Se formatea `mm:ss.cc` o `ss.cc`; nunca float (RN-027) |
| `DistanciaMilimetros` | entero ≥ 0 | Se formatea en metros con 2 decimales |
| `PrecisionCronometraje` | `MANUAL` \| `ELECTRONICO` | Obligatoria con cada tiempo (RN-027) |
| `Marca` | `{ tipo: TIEMPO\|DISTANCIA\|PUNTOS, valor: entero, precision }` | Solo se compara con marcas de la misma prueba, sexo, categoría y condiciones (RN-028) |
| `EstadoParticipacion` | `NORMAL` \| `DNS` \| `DNF` \| `DQ` \| `RET` | Si no es `NORMAL`, la marca es nula (RN-034) |
| `Marcador` | lista de parciales por periodo/set/asalto | El total se **deriva** de los parciales o de los eventos (goles); no se captura dos veces |
| `VersionRegla` | `{ reglaId, version }` | Todo cálculo publicado referencia la versión usada (RN-013) |
| `ClaveIdempotencia` | UUID enviado por el cliente | Una misma clave produce una sola mutación (RN-029) |
| `Instante` | ISO 8601 en UTC | Se muestra en `America/Lima` (RN-036) |
| `CodigoEscuela` | texto corto único por edición | Proviene de la lista oficial (PV-10), nunca inventado |

## 3. Agregados e invariantes

### 3.1 `Edicion`
- Estados: `BORRADOR → ABIERTA → EN_CURSO → CERRADA → ARCHIVADA`.
- Invariantes: identificador único (RN-001); fechas configurables (RN-002); en `CERRADA` o `ARCHIVADA` todo es de solo lectura (RN-022).
- Los 8 días de 2027 (RN-003 a RN-006) son **configuración**, no constantes del código.

### 3.2 `Inscripcion` (deportista o equipo en una competencia)
- Un deportista pertenece a una sola escuela por edición (RN-007).
- No puede estar en dos equipos de la misma competencia (RN-010).
- Las restricciones de cupos y requisitos son una política inyectable `PoliticaInscripcion` (RN-008, **PV**).

### 3.3 `Competencia` (disciplina + prueba + categoría + edición)
- Referencia una `VersionRegla` de `REGLA_COMPETICION`: formato, puntos por resultado, desempates, W.O. (RN-012, RN-013, RN-035 **PV**).
- Contiene `Fase`s; cada fase contiene `Grupo`s y `Encuentro`s.
- `Sorteo`: guarda semilla, algoritmo, versión, participantes y responsables; con la misma entrada el resultado es idéntico (RN-033).
- Programación: un `Encuentro` no puede chocar en sede, horario, participante ni descanso mínimo, salvo que haya una resolución autorizada y auditada (RN-011).

### 3.4 `Encuentro` y `Resultado` (núcleo)
- `Encuentro.tipo`: `PARTIDO` (colectivos, frontón), `SERIE` (natación y atletismo de pista), `COMBATE` (karate, kickboxing, wushu sanda), `FINAL_CAMPO` (saltos y lanzamientos), `EJECUCION` (wushu taolu, por puntuación).
- Un resultado **nunca se sobrescribe**: cada cambio crea una versión nueva (RN-015) con motivo auditado (RN-016).
- Separación de funciones: `validador ≠ registrador` (RN-032).
- Toda operación de registro, validación o publicación lleva una `ClaveIdempotencia` (RN-029).

```mermaid
stateDiagram-v2
  [*] --> BORRADOR: registrar
  BORRADOR --> BORRADOR: editar
  BORRADOR --> PENDIENTE: enviar a validación
  PENDIENTE --> RECHAZADO: rechazar (motivo obligatorio)
  RECHAZADO --> BORRADOR: reabrir para corregir
  PENDIENTE --> VALIDADO: validar (validador ≠ registrador)
  VALIDADO --> PUBLICADO: publicar (genera instantánea)
  PUBLICADO --> CORREGIDO: corregir (motivo + autorización); la versión queda cerrada
  CORREGIDO --> [*]
  note right of CORREGIDO: la corrección crea una versión nueva que empieza en PENDIENTE
  PUBLICADO --> ANULADO: anular (motivo + autorización)
  ANULADO --> [*]
```

Notas del flujo (RF-030):
- Solo `PUBLICADO` alimenta el medallero (RN-018). `VALIDADO` y `PUBLICADO` alimentan las estadísticas (RN-017).
- Mientras la corrección está pendiente, el público sigue viendo la última versión publicada, marcada «en revisión».
- `ANULADO` se excluye de estadísticas, clasificaciones y medallero, y la exclusión queda auditada (RN-023).

### 3.5 `Instantanea`
- Versión monotónica por edición. Cada publicación escribe `datos.vN.json` (inmutable) y luego `manifest.json` (apunta a N).
- Invariante: el manifiesto nunca apunta a una versión que aún no se ha escrito completa.
- Incluye la fecha de última actualización (RN-025) y **ningún dato personal privado** (RN-030).

### 3.6 `Usuario`
- Roles con alcance: `{ rol, edicion?, escuela?, disciplina? }` (RF-032). Mínimo privilegio.
- Los roles críticos (validación, administración) requieren MFA (RF-027).

## 4. Servicios de dominio (funciones puras)

| Servicio | Entrada | Salida | RN |
|---|---|---|---|
| `calcularTablaGrupo` | resultados válidos y regla versionada | posiciones con desempates aplicados | RN-012, RN-013, RN-017 |
| `calcularMedallero` | resultados publicados | oro, plata, bronce y total por escuela, ordenado por oros | RN-018 |
| `calcularPuntajeGeneral` | resultados publicados y regla de puntuación **aprobada** | puntaje por escuela, o `SIN_REGLA_APROBADA` | RN-019 (**PV** fórmula) |
| `generarFixture` | participantes, formato, sedes y franjas | encuentros y conflictos detectados | RN-011 |
| `ejecutarSorteo` | participantes, semilla y algoritmo | asignación reproducible | RN-033 |
| `asignarCarriles` | marcas de siembra y regla | carriles por serie | PV (reglamento) |
| `evaluarRecord` | marca nueva y récord vigente comparable | ¿es récord? | RN-028 |

Todos son deterministas y se prueban con Vitest sin I/O.

## 5. Puertos de la capa de aplicación

`EdicionRepo`, `InscripcionRepo`, `CompetenciaRepo`, `EncuentroRepo` (incluye las versiones del resultado), `UsuarioRepo`, `Auditoria`, `AlmacenInstantaneas` (R2 o Static Assets, según ADR-002), `Reloj`, `GeneradorIds`, `RegistroIdempotencia`.

## 6. Pendientes que afectan al dominio
PV-02 (reglamento), PV-03 (fórmula de puntuación), PV-04 (desempates), PV-05 (categorías), PV-10 (lista oficial de escuelas) y RN-035 (W.O. por deporte). Mientras no se validen, el dominio expone **interfaces de política** y los datos demostrativos las implementan, etiquetados.
