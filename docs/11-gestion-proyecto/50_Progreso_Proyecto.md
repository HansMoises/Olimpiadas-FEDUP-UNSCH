# 50 — Progreso del proyecto

## Sprint 1 — Prototipado y arquitectura (iniciado el 2026-12-09) · 🔄 En curso

Hecho:
- Escudo UNSCH aportado por el solicitante y guardado en `assets/logos/institucionales/LOGO_UNSCH.png`.
- Arquitectura de despliegue (tres planos), C4 de contexto y secuencia resultado → público en `03-arquitectura/15_Arquitectura_Software.md`.
- Diagrama draw.io: [abrir en el editor](https://app.diagrams.net/) (pegar el Mermaid de la sección 2 del doc 15).
- Modelo de datos conceptual y ER en `04-base-datos/17_Modelo_Datos.md`.
- Prompts de las 10 pantallas prioritarias en `02-diseno/Prompts_Stitch_Sprint1.md`.

Bloqueado o pendiente:
- La generación de pantallas en Stitch vía MCP falla por timeout (INC-STITCH-02). **Decisión del solicitante (2026-12-09): opción (a).** El solicitante genera las pantallas en la web de Stitch con `Prompts_Stitch_Sprint1.md`; el equipo las revisa vía MCP (`list_screens` y HTML) y las documenta.
- **Decisión del solicitante (2026-12-09):** la referencia visual de todo el sitio es «Pantalla 01 — Inicio» (`ec928944…`), con los logos oficiales que el solicitante añadió en Stitch. El estilo de las pantallas posteriores no le convence; el prefijo de los prompts se reescribió para heredar el estilo de Inicio. Logos locales en PNG y JPG en `assets/logos/institucionales/`.
- Copiar el original del logotipo FEDUP UNSCH a `assets/logos/institucionales/`.
- Respuestas a las decisiones del Sprint 0 (ADR-002/004, PV-15/16/17/18, fecha del evento).

## Sprint 0 — Preparación y análisis (2026-12-09) · ✅ Aprobado por el solicitante el 2026-12-09

### Entorno verificado
| Herramienta | Estado |
|---|---|
| Git 2.54.0 | Instalado. **El directorio no es un repositorio** (no inicializado: espera la decisión PV-18) |
| Node.js v24.16.0 / npm 11.13.0 | Instalados (Node 24 es LTS) |
| Claude Code 2.1.340 | Activo |
| VS Code 1.149.0 | Instalado. Ya tiene: Claude Code, ESLint, GitLens, Playwright. Faltan: Prettier, Tailwind CSS IntelliSense, Error Lens, GitHub Actions, REST Client, Markdown All in One, Code Spell Checker (+ español), Draw.io, EditorConfig |
| `cf` CLI 0.15.0 | Instalado, **sin sesión** |
| Wrangler | No instalado (se añadirá como devDependency local en el Sprint 2) |
| GitHub CLI (`gh`) | **No instalado** |
| MCP Google Stitch | Conectado y operativo |
| MCP Draw.io | Disponible (para diagramas del Sprint 1) |
| MCP Cloudflare | Solo el servidor *Developer Platform* (deprecado), sin autenticar. Se usa el `cf` CLI |
| Playwright / k6 | No instalados (Sprints 2 y 11) |

### Archivos creados
`CLAUDE.md`, `.gitignore`, `.editorconfig`, `.env.example`, `.vscode/extensions.json`, `.vscode/settings.json`, y en `docs/`: 00, 01, 47, Pendientes_Validacion (00-contexto); 04, 06/07, 08 (01-analisis); 26 (02-diseno); 30 (03-arquitectura); 35 (09-despliegue); 12, 13/14, 40, 48, 50 (11-gestion-proyecto).

### Pendientes del Sprint 0 que pasan al Sprint 1/2
- Aprobación de ADR-001, 002, 004 y 007.
- Respuesta a PV-15 (sesión `cf`), PV-16 (R2 y método de pago), PV-17 (identidad) y PV-18 (repositorio).
- Historias de usuario completas (09), casos de uso (10) y matriz de trazabilidad (11), que se construyen al refinar las épicas.

### Siguiente tarea
Sprint 1: generar en Stitch, de forma secuencial, las pantallas prioritarias (Programación, Centro de resultados, Detalle de encuentro, Natación, Atletismo, Clasificación, Medallero, Login admin, Panel admin, Registro de resultados y versión móvil 390 del Inicio), más los diagramas de arquitectura (C4, despliegue, ER) en Draw.io.

## Avance Sprint 1 — prototipos (2026-12-09)
- Las 12 pantallas prioritarias están generadas en Stitch y revisadas (ver `26_Prototipos_Stitch.md`): 01, 02, 03 v2, 04, 05, 06, 07, 08, 09 v2, 10, 11, 12.
- Pendiente del solicitante en Stitch: borrar los duplicados de la 04 (`76d6e229…`, `70f0e6db…`, `1b206789…`) y, si quiere, la 09 v1 (`ce350cd3…`).
- Documentación del Sprint 1 redactada: `01-analisis/09_Historias_Usuario.md` (26 HU con CA), `10_Casos_Uso.md` (16 CU, 5 especificados en detalle), `11_Matriz_Trazabilidad.md`, `03-arquitectura/16_Modelo_Dominio.md` (contextos, objetos de valor, agregados, máquina de estados del resultado) y `19_Diagramas_Complementarios.md` (C4 contenedores, CI/CD, secuencia de corrección).
- **Siguiente: revisión y aprobación del cierre del Sprint 1** por el solicitante. Bloqueantes para el Sprint 2: ADR-002 (R2), ADR-004 (Access o librería), ADR-007 (monorepo), PV-15 (`cf auth login`), PV-18 (repo privado o público).

## Cierre del Sprint 1 (2026-12-09)
- **Aprobado por el solicitante.** Decisiones: ADR-002 aceptada con condición (R2 solo sin método de pago; si no, Static Assets), ADR-004 aceptada (Cloudflare Access), repositorio privado (PV-18).
- Siguen abiertos: PV-01 (fecha de inauguración), PV-15 (`cf auth login`), ADR-007 (monorepo con npm workspaces, se confirma al planificar el Sprint 2).

## Sprint 2 — Fundamentos (iniciado 2026-12-09, aprobado por el solicitante)
Spec: `specs/fundamentos/`. Estado: T1–T10 completas en local.
- Monorepo npm workspaces; TypeScript 6, Vitest 5, ESLint 10, Prettier 3.
- `packages/domain`: TiempoCentesimas, DistanciaMilimetros, EstadoParticipacion y máquina de estados del resultado (RN-032, RN-016). 17 pruebas.
- `packages/contracts`: Zod 4 (salud y manifiesto). `packages/database`: Drizzle 0.45, migraciones 0000 (tablas base) y 0001 (auditoría inmutable por triggers, verificada); datos demo en `seeds/demo.sql`, fuera de las migraciones.
- `apps/api`: Hono 5 + Wrangler 4; `/api/v1/health` validado por contrato; `/api/v1/admin/*` responde 401 hasta integrar Cloudflare Access (Sprint 3). `wrangler.jsonc` sin IDs reales.
- `apps/web`: React 19 + Vite 8 + Tailwind 4 + React Router 8; tokens del sistema de diseño de Stitch; layouts público y admin con logos grandes; portada basada en «Pantalla 01 — Inicio».
- CI: `.github/workflows/ci.yml` listo (lint, typecheck, test, build, guardia de datos en migraciones, migraciones en D1 local); se activa al crear el repositorio privado.
- Verificado: typecheck, lint, 22 pruebas, build y arranque local de API y web.
- Notas: `npm audit` reporta 4 vulnerabilidades moderadas en esbuild, solo vía drizzle-kit (herramienta de desarrollo, no llega a producción). El escudo UNSCH pesa 445 KB y se optimizará (WebP) en EP-14. Las fuentes se cargan de Google Fonts; evaluar autoalojarlas.
- Pendiente del Sprint 2: crear el repositorio privado en GitHub (requiere autorización y `gh` o la web), primer commit, y la verificación de caché de doc 30 §5 (requiere `cf auth login`).
- 2026-12-09: repositorio privado `HansMoises/Olimpiadas-FEDUP-UNSCH` creado; CI verde (acciones v7). Inspección de solo lectura de la cuenta Cloudflare: subdominios libres, R2 habilitado sin método de pago, 3 Workers de otros proyectos que comparten la cuota (ver doc 35 §2).
- Para cerrar el Sprint 2 solo queda la verificación de caché (doc 30 §5), que requiere crear recursos y desplegar a staging: **necesita autorización expresa**.
- 2026-12-09 (autorizado): nombre técnico cambiado a **UNSCH FEDUP** (`unsch-fedup`). Creados D1 `unsch-fedup-staging` (región ENAM, migraciones 0000–0001 aplicadas, sin datos demo) y R2 `unsch-fedup-snapshots-staging`. Desplegado `unsch-fedup-api-staging` en https://unsch-fedup-api-staging.hans-garcia-27.workers.dev (web + API; DNS sin tocar). Smoke tests OK (health 200, admin 401, SPA 200).
- Verificaciones de caché (doc 30 §6): 1 aprobada, 3 medida (~22 s), 2 y 4 pendientes de autorización (DNS e instalación de k6).

## Cierre del Sprint 2 (2026-12-09)
- **Cerrado por decisión del solicitante**, con dos verificaciones diferidas: doc 30 §6 n.º 2 (Cache Rule de R2 con dominio propio: requiere autorizar el registro DNS `olimpiadas-dev`) y n.º 4 (k6: requiere autorizar su instalación). Deben completarse antes del hito H3 (MVP de competencia).
- Siguiente: planificar el Sprint 3 (EP-02: identidad con Cloudflare Access, RBAC, auditoría y dashboard) y esperar aprobación.

## Sprint 3 — Identidad, RBAC, auditoría y panel (iniciado 2026-12-09, aprobado)
Spec: `specs/identidad/`. Estado: T1–T10 completas **en local**.
- Dominio: 7 roles, 14 permisos, alcances GLOBAL/ESCUELA/DISCIPLINA y `puede()` puro (registrar y validar en roles distintos).
- Migración 0002: `usuario`, `asignacion_rol` (se revoca, no se borra; CHECK de coherencia del alcance) e `idempotencia` (24 h).
- API hexagonal: puertos, adaptadores en memoria y D1 (escrituras atómicas con `batch`: cambio + auditoría + respuesta idempotente), verificador de Cloudflare Access (jose, RS256, emisor/audiencia/expiración) y verificador de desarrollo solo con `APP_ENV = local`. Falla cerrada: sin Access configurado, `/admin/*` → 503.
- Endpoints: `GET /admin/yo`, `GET /admin/panel`, `GET /admin/auditoria` (solo ADMIN), `POST`/`DELETE /admin/usuarios/{id}/roles` (ADMIN, idempotentes y auditados; un admin no puede quitarse su propio ADMIN).
- Web: cliente tipado con los contratos, panel P10 con KPI y actividad auditada, pantalla «Sin acceso» (401/403/503) y selector de usuario demo solo en `vite dev`.
- Verificado: 44 pruebas (incluye JWT firmados con claves generadas, caducados, de otra audiencia y otra clave), typecheck, lint, build y prueba manual contra D1 local (401/403/201/replay/409, una sola entrada de auditoría por clave).
- Pendiente con autorización: activar Cloudflare Zero Trust (riesgo R-20: puede pedir método de pago), crear la aplicación de Access para staging, aplicar la migración 0002 en D1 staging y desplegar. Mientras tanto, staging responde 503 en `/admin/*`.
- Nota operativa: en Windows, detener una tarea de `wrangler dev` deja procesos `workerd` huérfanos que bloquean `.wrangler/state`; hay que cerrarlos antes de recrear la base local.
- 2026-12-09 (autorizado): Zero Trust activado **sin método de pago** (equipo `unsch-fedup.cloudflareaccess.com`, sesión 12 h; R-20 no se materializó). IdP: PIN de un solo uso por correo. Aplicación de Access «UNSCH FEDUP — panel (staging)» sobre `/admin` y `/api/v1/admin` del Worker de staging; política: solo el correo del solicitante. Migración 0002 aplicada en D1 staging; redesplegado con `ACCESS_TEAM_DOMAIN` y `ACCESS_AUD`.
- Verificado en staging: `/admin` y `/api/v1/admin/*` redirigen (302) al login de Access; JWT falsos y `X-Dev-Usuario` no llegan al Worker; la portada sigue pública.
- 2026-12-09 (autorizado): creado el primer ADMIN global en D1 staging (correo del solicitante), con su registro de auditoría `ROL_OTORGADO` por `sistema-bootstrap`. El correo no se guarda en el repositorio.

## Sprint 4 — Ediciones, escuelas y catálogo (iniciado 2026-12-09, aprobado: «siguiente»)
Fase A (EP-03, spec `specs/catalogo/`): T1–T8 completas **en local**.
- Dominio: ciclo de vida de la edición (avanza un paso; cerrada = solo lectura), código de escuela derivado del nombre (sin siglas inventadas), normalización de nombres de prueba, ramas con `POR_DEFINIR` cuando el solicitante no indicó rama.
- Migración 0003: `escuela.origen` (APORTADA/OFICIAL), `categoria`, `competencia` (edición+disciplina+rama+categoría), `prueba` (unicidad por nombre normalizado) y `jornada`.
- Seed `seeds/catalogo-2027.sql` (re-ejecutable): edición 18 (no demo), 8 jornadas, **31 escuelas APORTADAS** del contexto maestro, 11 disciplinas, **15 competencias** (7 colectivas + 8 individuales; Wushu, Kickboxing, Karate, Atletismo y Natación con rama POR_DEFINIR), prueba «Torneo» en colectivas y frontón. Las pruebas de atletismo/natación/combate se crean desde el panel. El seed demo ya no crea edición ni escuelas.
- API: ediciones (PATCH con transiciones y fechas), escuelas (crear, actualizar, validar como oficial), catálogo por edición, crear/editar pruebas. Todo auditado e idempotente; unicidad de D1 → 409.
- Web: páginas «Escuelas» (31, con estado de validación y «Marcar oficial» con motivo) y «Catálogo» (jornadas, disciplinas, ramas, pruebas y alta de pruebas). Las mutaciones reutilizan la clave de idempotencia al reintentar.
- Verificado: 56 pruebas, typecheck, lint, build y prueba manual contra D1 local.
- Siguiente: fase B (EP-04, inscripciones: delegaciones, deportistas y equipos). Requiere definir con el solicitante qué datos personales se registran (PV-09, Ley 29733).
- 2026-12-09 (autorizado): fase A subida a GitHub; migración 0003 y `catalogo-2027.sql` aplicados en D1 staging (31 escuelas, 15 competencias, 8 jornadas).
- **Replanificación del solicitante:** inscripciones al Sprint 11 (no hay estudiantes registrados aún); ver doc 13/14. La decisión sobre datos personales (PV-09) queda para ese sprint.
- **Portada pública fiel a «Pantalla 01 — Inicio»** (para la exposición del 2026-12-10): barra institucional, menú guindo, hero con collage y corte diagonal, cuenta regresiva sin cifras inventadas, cifras de la edición, en vivo, agenda, últimos resultados, disciplinas, 31 escuelas, tablas (clasificación general bloqueada hasta aprobar la fórmula, RN-019), noticias y calendario. Datos ficticios con la etiqueta «Datos demostrativos». Imágenes de Stitch optimizadas a WebP (670 KB en total); se excluyeron las que mostraban marcas comerciales de terceros y los retratos de personas generadas (ver `docs/02-diseno/imagenes-portada.md`). Escudo UNSCH optimizado de 445 KB a 91 KB. Verificada con capturas de escritorio (1440 px) y móvil (390 px).

## Sprint 5 — Programación, sorteo y publicación (iniciado 2026-12-09, aprobado)
Spec: `specs/programacion/`. T1–T9 completas en local.
- Dominio: sorteo reproducible `fisher-yates-mulberry32-v1` (semilla con FNV-1a; independiente del orden de entrada), fixture todos contra todos (método del círculo), detección de choques de sede/escuela/descanso (60 min) y conversión hora de Lima ↔ UTC.
- Migración 0004: `participacion`, `sorteo` (evidencia completa, uno por competencia), `grupo`, `grupo_participante`, `encuentro`, `publicacion`.
- API: participantes (solo colectivas, antes del sorteo), sorteo + fixture en un batch, programar/reprogramar con 409 y lista de conflictos, publicación de instantáneas a R2 (datos inmutables primero, manifiesto al final) y ruta **provisional** `/api/v1/publico/*` que sirve R2 con caché hasta autorizar el dominio propio del bucket.
- Web: panel «Programación» (publicar, equipos, sorteo con semilla en el acta, fixture y horarios) y página pública «Programación» (P03 v2) que lee el manifiesto cada 45 s con la pestaña visible, filtros por día/disciplina/escuela/sede y aviso sin conexión.
- Verificado: 76 pruebas, typecheck, lint, build y flujo completo contra D1/R2 locales (sorteo 2×4 con 12 partidos, choque de sede 409, reprogramación con motivo, publicación v2 sin datos de usuarios).
- **Hallazgo:** D1 admite como máximo **100 parámetros por sentencia**; los INSERT de varias filas fallaban con 31 escuelas o 12 partidos. Se insertan fila por fila dentro del mismo batch (atómico). Las pruebas en memoria no detectan este límite: la prueba contra D1 local es obligatoria en cada sprint.

## Sprint 6 — Resultados colectivos, validación y tablas (iniciado 2026-12-09, aprobado)
Spec: `specs/resultados/`. T1–T9 completas.
- Dominio: marcador derivado de parciales por formato (GOLES, PUNTOS, SETS; sets empatados y empates no permitidos se rechazan) y tabla de grupo con desempates configurables (puntos, diferencia, a favor, enfrentamiento directo).
- Migración 0005: `regla_competicion` (versionada, PROPUESTA/APROBADA) y `resultado` (versionado, nunca se sobrescribe). Seed `reglas-propuestas-2027.sql` con reglas **propuestas** (PV-04): futsal y fútbol 3/1/0 con empate; básquet, vóley y frontón 2/0/1 sin empate.
- API: registrar (permiso con alcance de disciplina; solo encuentros programados), validar = publicar + encuentro FINALIZADO + nueva instantánea (RN-032 con 403 «separacion_de_funciones»), rechazar con motivo, corregir (nueva versión; la anterior pasa a CORREGIDO al validar), cola de validación con `esPropio`. Publicación extraída a un servicio compartido; la instantánea incluye marcadores publicados y tablas calculadas en el dominio.
- Panel: KPI reales (pendientes de validación, encuentros de hoy en hora de Lima, última publicación). Páginas «Resultados» (registro con vista previa del marcador calculado y corrección con motivo) y «Validación» (validar/rechazar; bloqueo visible para el autor).
- Público: página «Resultados» (tablas por grupo con aviso de reglas pendientes y finalizados con parciales) y marcador en «Programación».
- Verificado: 91 pruebas, typecheck, lint, build y flujo real contra D1 local (registro 3–2, autovalidación 403, validación por otro usuario → versión 3 publicada con tabla).
- ESLint: se permite el prefijo `_` para variables descartadas al desestructurar.
- 2026-12-09 (autorizado): segunda cuenta para la demostración en staging: rol **VALIDADOR** global en D1 staging (auditado, `sistema-bootstrap`) y agregada a la política de Access «Organizadores autorizados (staging)». Los correos no se guardan en el repositorio. Pendiente: pantalla de gestión de usuarios (hoy los roles se asignan por API).

- 2026-12-09 (autorizado): en staging se agregan el rol **ORGANIZADOR** (además de VALIDADOR) a la segunda cuenta y 2 sedes demostrativas (`es_demo = 1`, auditadas) para poder programar partidos en la demostración. Se reemplazarán por las sedes oficiales (PV pendiente).

## Sprint 7 — Resultados individuales (iniciado 2026-12-09, aprobado)
Spec: `specs/resultados-individuales/`. T1–T9 completas.
- Dominio: clasificación por tipo de marca (TIEMPO ascendente; DISTANCIA y PUNTOS descendentes; empates comparten posición; DNS/DNF/DQ/RET al final sin posición), mejor intento válido en campo (nulos «X») y resolución de combates (suma de asaltos; empate exige DECISION; KO, descalificación y abandono con ganador declarado). Sin reglamentos inventados (PV-02/PV-05).
- Migración 0006: `participante` (demostrativo, sin datos personales), `hoja` (serie, semifinal, final o combate), `hoja_entrada` y `resultado_individual` (versionado).
- API: hojas por prueba, entradas por escuela con «Deportista demostrativo N» generado, registro con clasificación calculada, validar y publicar (RN-032), rechazar, corregir y cola individual. La instantánea incluye `individuales`.
- Web: página «Individuales» del panel (hojas, carriles o esquinas, marcas con cronometraje manual o electrónico, intentos, viento y asaltos), cola individual en «Validación» y pestaña pública «Individuales» en «Resultados» con podio.
- Verificado: 106 pruebas, typecheck, lint, build y flujo real contra D1 local (serie de 3 con DQ, autovalidación 403, publicación v4 sin correos).
- Las pruebas individuales (p. ej. «50 m libre») se crean desde Catálogo; ninguna se carga como oficial.

## Sprint 8A — Llaves eliminatorias (iniciado 2026-12-09, aprobado)
Spec: `specs/llaves/`. T1–T9 completas. El Sprint 8 del roadmap («Clasificaciones») se divide en **8A (llaves)** y **8B (medallero, clasificación general, récords y estadísticas, dependientes de PV-03)**.
- Dominio: propagación pura e idempotente de la llave (2, 4, 8 o 16), con fases (octavos a final), tercer puesto opcional y pases directos (incluidos cruces vacíos).
- Migración 0007: `llave`, `llave_cruce` y `resultado.desempate`.
- Sin siembra inventada: la organización elige los cruces de la primera ronda. En eliminatoria, un empate exige **desempate** (p. ej. penales); en grupos, el desempate se rechaza.
- Sincronización al validar: crea los encuentros cuando ambos rivales se conocen y actualiza los que aún no tienen resultados. Si ya los tienen, marca un **conflicto** visible y no los toca. Los partidos de la llave son encuentros normales (programación, conflictos y validación) y no suman a las tablas de grupo.
- Web: paso «4. Fase eliminatoria» en Programación (crear la llave y ver el cuadro), desempate en el registro y en la cola de validación, y pestaña pública «Llaves» con el campeón.
- Verificado: 117 pruebas, typecheck, lint, build y flujo real contra D1 local (semifinal 1–1 con desempate 5–4; la final y el tercer puesto se crean solos; publicación v6).

## Sprint 8B — Medallero, clasificación general, mejores marcas y estadísticas (iniciado 2026-12-09, aprobado)
Spec: `specs/clasificacion/`. T1–T9 completas.
- Dominio: puestos de la llave (con o sin tercer puesto), medallero (oros, platas, bronces; empates comparten posición) y clasificación general con la regla configurada.
- Migración 0008: `regla_clasificacion` versionada por edición. **Empieza vacía**: la fórmula la ingresa la organización con el dato de FEDUP (PV-03). Estado PROPUESTA hasta que el ADMIN la aprueba con el acta; solo entonces se publica la clasificación general (RN-019, HU-070 CA1).
- El bronce sin partido por el tercer puesto lo define la regla (ambos semifinalistas o ninguno); mientras no se defina, queda pendiente y se avisa.
- La instantánea suma `medallero`, `podios`, `clasificacion` (null sin aprobación), `reglaClasificacion`, `mejoresMarcas` (mejor marca de la edición por prueba, «por validar»; sin récords históricos inventados, PV-10) y `estadisticas` por escuela.
- Web: panel «Clasificación» (regla, aprobación y vista previa) y páginas públicas «Medallero» (podios y filtro) y «Clasificación» (general o aviso, mejores marcas y estadísticas).
- Rendimiento: el panel se carga en un fragmento aparte (`AppAdmin`, 17 kB gzip) y el sitio público no lo descarga.
- Verificado: 128 pruebas, typecheck, lint, build y flujo real contra D1 local.

## Sprint 9 — Reportes institucionales Word y PDF (iniciado 2026-12-09, aprobado)
Spec: `specs/reportes/`. T1–T8 completas.
- Catálogo completo de los **26 reportes** del encargo (§43), generados en el navegador (ADR-006) con `docx` 9.16.2, `jspdf` 4.2.1 y `jspdf-autotable` 5.0.9 (MIT, sin vulnerabilidades), cargados de forma diferida.
- Modelo neutro (títulos, párrafos, avisos, tablas, barras y firmas) → renderizadores Word (A4 editable) y PDF (A4) con encabezado institucional (escudo UNSCH, FEDUP, universidad, Vicerrectorado Académico, Dirección de Bienestar Universitario y evento), metadatos (edición, fecha de Lima, versión de datos, responsable, código y filtros) y pie con «Página X de Y».
- Oficial / informativo diferenciados; los oficiales llevan espacios de firma rotulados «Espacio para firma». Los datos demostrativos se marcan en cada página. Los reportes sin datos lo dicen. La clasificación general sin regla aprobada muestra el aviso y no tiene puntajes.
- `POST /admin/reportes/emisiones` (`reporte.generar`): código `REP-AAAAMMDD-xxxxxx` y auditoría `REPORTE_EMITIDO`. El informe de incidencias usa la auditoría (`auditoria.ver`).
- Panel «Reportes»: filtros por fecha, escuela, competencia y sede; tarjetas con Word y PDF.
- Verificado: 137 pruebas (los 26 reportes en ambos formatos; los `.docx` validados como A4 con encabezado y logos), revisión visual de los PDF, typecheck, lint y build.
- Pendiente: logos oficiales vectoriales (PV-07/08); se usan los PNG actuales.

## Sprint 10 — PWA, modo degradado, actualización adaptativa, imágenes y monitoreo (iniciado 2026-12-09, aprobado)
Spec: `specs/pwa/`. T1–T7 completas.
- Instantánea: **un solo almacén** por edición (una consulta por ciclo); intervalo de 30 s con actividad en curso o próxima y de 2 min sin ella; pausa con la pestaña oculta; espera exponencial con jitter ante errores (30 s a 10 min). La última instantánea se guarda en el navegador y se muestra al instante y sin red (RNF-004). Barra «Actualizado hace X / Actualizar / Sin conexión» en Programación, Resultados, Medallero y Clasificación (no en la portada, para no gastar cuota).
- PWA sin dependencias: `sw.js` propio (navegación con red primero y shell de respaldo; estáticos con caché primero; `datos.vN.json` inmutables en caché, se conservan 3). **No intercepta `/admin`, `/api/v1/admin` ni `/cdn-cgi`** (Cloudflare Access). Manifiesto web e íconos 192/512/maskable/apple. Solo se registra en producción.
- Imágenes: la imagen principal pasa a `<img>` con `srcset` (variante de 800 px: 76 KB frente a 228 KB) y `fetchpriority="high"`; dimensiones explícitas y `decoding="async"` en el resto (CLS).
- Monitoreo (RF-035): `GET /admin/operacion` y página «Operación» con la última publicación, la actividad del día de Lima y los semáforos de cuota (50/75/90 % de 100 000 solicitudes, 5 M filas leídas y 100 k filas escritas por día). El consumo de la cuenta se lee de la GraphQL Analytics API (campos verificados en la documentación) solo si existe el secreto `CF_ANALYTICS_TOKEN` (solo lectura). Sin él se muestra el procedimiento manual.
- Corrección detectada por las pruebas: el nivel de cuota se calcula con el porcentaje exacto (49,999 % ya no cuenta como 50 %).
- Verificado: 143 pruebas, typecheck, lint y build.
- 2026-12-09 — **Auditoría responsive** (pedido del solicitante: la plataforma debe ser responsive). Se midió el desborde horizontal de 17 vistas, públicas y del panel, incluidos los estados interactivos (competencia elegida y pestañas), a 360, 390, 768 y 1024 px: 68 combinaciones. Correcciones:
  - **Panel sin menú en celular y tablet** (< 1024 px): nuevo botón ☰ con panel deslizable (accesible, se cierra con Esc y al navegar).
  - Pestañas de «Resultados» a todo el ancho y tarjetas de finalizados que parten los nombres largos. De paso, el trofeo considera el desempate.
  - Actividad reciente del panel que se ajusta; tablas de posiciones y medallero con desplazamiento propio; `min-w-0` en los hijos de grillas con tablas.
  - Resultado final: **68/68 sin desborde**, con revisión visual a 390 px (menú, fixture del panel y resultados).
  - Nota de método: Edge en modo headless no respeta ventanas menores de ~500 px. Las pruebas en celular se hacen dentro de un `iframe` del ancho real. Las E2E con Playwright (Sprint 12) automatizarán esta auditoría.
- 2026-12-09 — Monitoreo: `CF_ACCOUNT_ID` agregado a las variables de staging. La sesión `cf` **no tiene permiso para crear tokens** (403 en `/accounts/{id}/tokens/permission_groups`), así que el token de analíticas de solo lectura lo crea el solicitante en el dashboard y lo carga como secreto `CF_ANALYTICS_TOKEN`.

- 2026-12-09 — El solicitante creó el token de cuenta de solo lectura (Account Analytics: Read) y lo cargó como secreto `CF_ANALYTICS_TOKEN` en staging (`wrangler secret list` lo confirma). El valor nunca pasó por el repositorio ni por la conversación.

## Sprint 11 — Usuarios y roles; deportistas e inscripciones (iniciado 2026-12-09, aprobado)
Spec: `specs/inscripciones/`. Decisiones del solicitante registradas en **ADR-012**: nombre público solo con consentimiento; código de matrícula como identificador privado (sin DNI); delegados de escuela con aprobación de la organización.
- **11A Usuarios y roles (HU-011):** `GET/POST /admin/usuarios` (alta atómica con el primer rol; correo normalizado y único) y página «Usuarios» con roles por alcance (global, escuela o disciplina) y revocación. Las cuentas nuevas también deben agregarse a la política de Cloudflare Access (la página lo recuerda).
- **11B Deportistas e inscripciones (HU-022):** migración 0009 (`deportista`, `inscripcion`, `participante.deportista_id`).
  - El delegado registra y edita solo los deportistas de su escuela (alcance validado en el servidor).
  - Código de matrícula único por edición (RN-007) e inscripción única por competencia (RN-010).
  - Elegibilidad por rama. La aprobación usa el nuevo permiso `inscripcion.aprobar` (Organizador y Administrador).
  - Consentimiento revocable. La baja **anonimiza** si el deportista ya compitió y elimina si no.
- **Privacidad (Ley 29733):**
  - la auditoría guarda ids y nombres de campos, nunca nombres ni códigos;
  - el código nunca sale en la instantánea;
  - la etiqueta pública se calcula al publicar (nombre solo con consentimiento vigente; si no, «Deportista de [Escuela]»);
  - al **retirar el consentimiento o dar de baja**, se republica y se **borran las versiones anteriores** de la instantánea en R2.
- **Integración:** las hojas individuales permiten elegir deportistas con inscripción aprobada (o un participante demostrativo). Páginas «Deportistas» (delegado) e «Inscripciones» (aprobación). El **menú del panel se filtra por permisos**: el delegado ve solo Panel y Deportistas.
- **Verificado:**
  - 152 pruebas, incluido el flujo completo de consentimiento;
  - D1 local: 403 entre escuelas, el delegado no aprueba y la auditoría no contiene datos personales;
  - auditoría responsive de las páginas nuevas a 360–1024 px, sin desborde;
  - typecheck, lint y build.
- **Pendiente:** el texto del consentimiento (PV-11) y los cupos y requisitos académicos (RN-008, PV).

## Sprint 12 — Pruebas integrales (iniciado 2026-12-09/10, aprobado)
Spec: `specs/pruebas-integrales/`.
- **E2E (Playwright 1.65, Apache-2.0)** con el Edge instalado (en CI, Chromium), en un **entorno aislado**: D1/R2 propias en `.wrangler/e2e`, recreadas en cada corrida con migraciones y semillas; API en :8788; web en :5174 y build de producción en :5175. Flujos cubiertos:
  - navegación pública y pestañas;
  - **responsive** sin desborde (públicas a 360/390/768/1440; panel a 360/768/1440);
  - menú del celular y menú filtrado del delegado; cuenta sin roles;
  - ciclo sorteo → programación → registro → validación → público;
  - inscripción con aprobación; descarga de PDF y Word.
- **Accesibilidad (axe-core 4.14, WCAG 2.2 AA):** 12 páginas sin violaciones críticas ni graves. Se corrigió el contraste: verde `exito` #188038 (5,0:1) y grises secundarios al 70 % (5,8:1).
- **Seguridad:**
  - cabeceras en estáticos (`_headers`: CSP sin `unsafe-eval`, HSTS, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP) y en la API (`secureHeaders`, CSP `default-src 'none'`);
  - Zod en modo `jitless`;
  - **CSP probada con el build de producción**, con control negativo (un script en línea queda bloqueado): el sitio y los reportes Word/PDF funcionan sin violaciones;
  - `connect-src` incluye las fuentes de Google, que el service worker necesita.
- **Recuperación:** `npm run db:respaldo:staging` (doc 36), con 29/29 tablas idénticas. Hallazgo: el export completo de D1 no es restaurable tal cual (orden alfabético frente a claves foráneas); el procedimiento es migraciones + datos.
- **Carga:** `pruebas/carga/publico.js` (k6, 600 iteraciones ≈ 1,2 % de la cuota diaria, solo staging). **Ejecución pendiente**: k6 requiere instalación global (autorización del solicitante).
- **CI:** nuevo job `e2e` (sin secretos ni despliegues).
- **Verificado:** 30 E2E y 153 pruebas unitarias/integración, typecheck, lint y build.
- Pendiente informativo: 4 vulnerabilidades moderadas de `drizzle-kit` (herramienta de desarrollo, por un esbuild antiguo); no llegan a producción.

## Sprint 13 — Despliegue a producción (2026-12-10, autorizado)
Decisiones del solicitante: dominio `juegos.mesa-maestra.site`; crear recursos y desplegar; acceso inicial solo para el solicitante (ADR-013).
- **Recursos creados (plan Free, sin método de pago):** D1 `unsch-fedup-prod` (ENAM), R2 `unsch-fedup-snapshots-prod`, Worker `unsch-fedup-api-prod` con dominio propio (sin workers.dev) y app de Access de producción (solo el correo del solicitante).
- **DNS:** un único registro nuevo (`AAAA juegos`); los 9 existentes no se modificaron.
- **Datos:** migraciones 0000–0009, catálogo aportado, reglas propuestas y ADMIN bootstrap auditado. 0 filas demostrativas.
- **Producción sin datos demostrativos (RN-026):**
  - web compilada por entorno; la portada reemplaza las secciones de ejemplo por «Sigue los juegos»;
  - se oculta «Noticias»;
  - `scripts/desplegar.mjs` bloquea el despliegue si hay filas `es_demo`.
- **Funciones agregadas para operar en producción:** alta de sedes oficiales desde el panel (PV-06); frontón incluido en Programación.
- **Verificación:**
  - 11/11 pruebas de humo en staging y producción (`scripts/humo.mjs`): portada, rutas, cabeceras de seguridad, entorno, Access obligatorio, cabecera de desarrollo ignorada y PWA;
  - 154 pruebas unitarias y 30 E2E;
  - revisión visual de la portada de producción.
- **Documentación:** doc 37 (despliegue, reversión, congelamiento y accesos) y doc 38 (guía por rol para la capacitación).
- **Pendiente:** el solicitante debe pulsar «Publicar» en producción (primera instantánea) y registrar las sedes. Además: datos oficiales PV-01/02/03/06/07/08/11, token de analíticas en producción y k6.

### Observaciones del solicitante en producción (2026-12-10) — corregidas
- **Sedes:** ahora se pueden **editar** (nombre/dirección) y **eliminar**. Una sede con partidos o series asignados no se elimina (409, con mensaje claro). Además, el panel «Sedes» ya no se cierra solo al agregar una sede (error detectado por la prueba E2E).
- **Sorteo:** **«Anular sorteo»** (`DELETE /admin/competencias/{id}/sorteo`, `sorteo.ejecutar`): borra los grupos y los partidos de grupos para volver a sortear. Queda auditado con la semilla anterior y el motivo (trazabilidad RN-033). No se permite si algún partido de grupos ya tiene resultados.
- **Llave (preventivo, mismo caso):** **«Anular llave»** (`DELETE /admin/competencias/{id}/llave`), protegida si hay resultados y auditada con los cruces originales.
- **Verificado:** 158 pruebas unitarias y de integración (incluidos los bloqueos por uso o por resultados) y 31 E2E (nueva prueba que reproduce ambas observaciones desde la interfaz).


## Sprint 14 — Preparación para la operación durante el evento (2026-12-10, autorizado) · ✅ Preparación completa
Autorizado por el solicitante: (a) dominio propio de R2 para datos públicos + UNA regla de caché limitada a ese nombre; (b) respaldos diarios automáticos en Cloudflare; (c) instalar k6 y probar carga en staging.

- [x] **Datos públicos desde R2:** `datos-juegos.mesa-maestra.site` conectado a `unsch-fedup-snapshots-prod` (TLS ≥ 1.2). DNS de `mesa-maestra.site`: 10 → 11 registros (solo se agregó `datos-juegos`; nada ajeno se tocó). CORS del bucket: solo `GET/HEAD` desde `https://juegos.mesa-maestra.site`.
- [x] Web de producción construida con `VITE_PUBLICO_BASE` = dominio de datos; si falla, cae a `/api/v1/publico`. CSP `connect-src` y service worker (v2) actualizados. Verificado en producción con Playwright: el manifiesto se pide a `datos-juegos.mesa-maestra.site`.
- [x] Hallazgo: la zona compartida `mesa-maestra.site` inyecta scripts de Cloudflare (detección de bots y beacon de Web Analytics). La CSP los bloquea sin efecto en el sitio; no se modificó la configuración de la zona (es de Mesa Maestra). La verificación de entorno los tolera solo cuando la inyección está presente.
- [x] **Regla de caché** «UNSCH FEDUP - datos públicos», creada por el solicitante en el panel (única regla de caché de la zona, limitada a `datos-juegos`). Verificada con GET: datos `HIT`, manifiesto renovado cada 15 s. Las pruebas de humo de producción la comprueban.
- [x] **Respaldos automáticos:** cron diario en producción, buckets privados `unsch-fedup-respaldos-{prod,staging}`, 30 días, «Respaldar ahora» (ADMIN) y tarjeta en Operación. Restauración desde R2 verificada en local: 29/29 tablas (doc 36).
- [x] **k6** en staging (k6 2.4.0): 1800 solicitudes, 0 % de errores, p95 ≤ 212 ms en todos los tipos (umbrales cumplidos).
- Pruebas: 158 unitarias/integración, 31 E2E (1 omitida), humo staging 11/11 y producción 12/12.
