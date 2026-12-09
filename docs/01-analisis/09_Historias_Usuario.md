# 09 — Historias de usuario (Sprint 1)

> Formato: *Como [rol], quiero [acción], para [beneficio].* Cada historia tiene criterios de aceptación (CA) verificables y referencia RF/RN/pantalla.
> Prioridad MoSCoW heredada de la épica (`12_Product_Backlog.md`). Las estimaciones en puntos se fijan en el refinamiento de cada sprint.
> Roles: Visitante · Administrador general · Organizador · Coordinador de disciplina · Delegado de escuela · Resp. de resultados · Resp. de validación · Resp. de comunicaciones.

## EP-02 — Identidad, RBAC, auditoría y dashboard

**HU-010** (M) — Como *organizador*, quiero iniciar sesión con mi correo institucional y un segundo factor, para que nadie más opere con mi cuenta. *(RF-027 · P09)*
- CA1: Sin el segundo factor no se accede a funciones de validación ni de administración.
- CA2: Tras 5 intentos fallidos se bloquea temporalmente y se audita.
- CA3: El formulario tiene verificación anti-bots (Turnstile) y no revela si el correo existe.

**HU-011** (M) — Como *administrador general*, quiero asignar roles con alcance por escuela o disciplina, para dar a cada persona solo lo que necesita. *(RF-032)*
- CA1: Un coordinador de futsal no puede editar resultados de natación.
- CA2: Revocar un rol cierra las sesiones activas de ese usuario en ≤ 1 min.

**HU-012** (M) — Como *administrador general*, quiero ver una auditoría inmutable de las operaciones críticas, para reconstruir quién hizo qué y cuándo. *(RF-033 · RN-016)*
- CA1: Cada registro tiene usuario, acción, entidad, valores antes/después, motivo, fecha UTC e IP truncada.
- CA2: Ningún rol, ni siquiera el administrador, puede editar o borrar registros de auditoría.

**HU-013** (M) — Como *responsable de validación*, quiero un panel con mis pendientes, los encuentros del día, los conflictos y el estado de publicación, para priorizar mi trabajo. *(RF-028 · P10)*
- CA1: Los KPI muestran el estado con icono y texto.
- CA2: El contador de pendientes coincide con la tabla «Resultados por validar».

## EP-03 / EP-04 — Configuración e inscripciones

**HU-020** (M) — Como *administrador general*, quiero crear una edición con sus días y fechas configurables, para preparar los juegos sin tocar código. *(RF-005 · RN-001/002/022)*
- CA1: Las fechas pueden quedar «por confirmar» y el portal lo muestra así.
- CA2: Una edición cerrada no admite cambios.

**HU-021** (M) — Como *organizador*, quiero configurar disciplinas, modalidades, categorías y pruebas, para cubrir las 7 colectivas y 8 individuales sin desarrollo adicional. *(RF-004 · RN-012)*
- CA1: Puedo añadir una prueba (p. ej. «200 m pecho») desde el panel y aparece en el portal tras publicar.

**HU-022** (M) — Como *delegado de escuela*, quiero inscribir a mis deportistas y equipos, para que participen en las competencias. *(RF-006 · RN-007/008/010)*
- CA1: Se impide inscribir a un deportista en dos escuelas o en dos equipos de la misma competencia.
- CA2: Los datos privados (DNI, teléfono, salud) no aparecen en ninguna vista pública (RN-030).

## EP-05 — Sorteos, fixture y programación

**HU-030** (M) — Como *coordinador de disciplina*, quiero ejecutar un sorteo con semilla registrada, para que cualquiera pueda verificar que fue justo. *(RF-007 · RN-033)*
- CA1: Repetir el sorteo con la misma semilla y participantes da el mismo resultado.

**HU-031** (M) — Como *organizador*, quiero generar el fixture y ver los conflictos de sede, horario y descanso, para corregirlos antes de publicar. *(RF-010 · RN-011)*
- CA1: Un conflicto bloquea la publicación salvo resolución autorizada y auditada.

**HU-032** (M) — Como *organizador*, quiero reprogramar un encuentro indicando el motivo, para que el público vea el cambio. *(RF-009/024 · P03)*
- CA1: El encuentro muestra «REPROGRAMADO 10:00 → 15:00» con icono y aparece en «Cambios de programación».

## EP-06 — Publicación y portal público

**HU-001** (M) — Como *estudiante en la tribuna*, quiero ver los encuentros en curso y el marcador actualizado sin registrarme, para seguir a mi escuela desde el celular. *(RF-001/011 · RN-020/025 · P01, P02, P12)*
- CA1: El estado (EN VIVO, FINALIZADO, REPROGRAMADO) se muestra con texto, no solo con color.
- CA2: Se muestra «Actualizado hace X s» y se refresca cada 30–60 s mientras la pestaña está activa.
- CA3: Sin conexión se muestra la última información con el aviso «datos desactualizados».

**HU-040** (M) — Como *visitante*, quiero consultar la programación por día, disciplina, escuela, sede y fase, para planificar a qué partidos ir. *(RF-009 · P03)*
- CA1: Los filtros se combinan y la URL los conserva para compartir.
- CA2: Puedo descargar la programación en PDF y añadir un encuentro a mi calendario (.ics).

**HU-041** (M) — Como *visitante*, quiero ver el directorio de las 31 escuelas y el perfil de cada una, para seguir su desempeño. *(RF-002/003)*
- CA1: Los nombres y códigos provienen de la lista oficial (PV-10).

**HU-042** (M) — Como *sistema*, quiero publicar instantáneas JSON versionadas con un manifiesto, para que el público lea sin consumir el Worker ni D1. *(RF-036 · ADR-002)*
- CA1: El manifiesto se actualiza solo después de escribir completo `datos.vN.json`.
- CA2: El portal funciona aunque se agote la cuota diaria de Workers (lectura desde CDN).

## EP-07 — Resultados colectivos

**HU-002** (M) — Como *responsable de resultados*, quiero registrar el marcador de un partido de futsal con goleadores y tarjetas, para enviarlo a validación. *(RF-012/029 · RN-029 · P11)*
- CA1: Se rechazan valores negativos o encuentros no programados.
- CA2: El total se calcula a partir de los goles y no se escribe dos veces.
- CA3: Reenviar con la misma clave de idempotencia no duplica el resultado.
- CA4: Queda en «Pendiente de validación» y se audita.

**HU-003** (M) — Como *responsable de validación*, quiero aprobar o rechazar un resultado con motivo, para garantizar su exactitud antes de publicarlo. *(RF-030 · RN-014/032)*
- CA1: No puedo validar un resultado que yo registré.
- CA2: Al validar y publicar se regenera la instantánea y el público lo ve en ≤ 2 min (meta).

**HU-050** (M) — Como *responsable de validación*, quiero corregir un resultado publicado creando una nueva versión con motivo, para enmendar errores sin perder el historial. *(RN-015/016)*
- CA1: La versión anterior sigue consultable en el historial.
- CA2: Mientras la corrección no se valide, el público ve la versión vigente marcada «en revisión».

**HU-051** (M) — Como *visitante*, quiero ver el detalle de un encuentro con línea de tiempo, plantillas y estadísticas, para revivir el partido. *(RF-012 · P04)*

## EP-08 / EP-09 / EP-10 — Individuales

**HU-060** (M) — Como *responsable de resultados de natación*, quiero registrar tiempos en mm:ss.cc con parciales y estados DQ/DNS/DNF, para publicar las series y finales. *(RF-015 · RN-027/034 · P05, P11)*
- CA1: El tiempo se guarda como entero en centésimas y se registra la precisión del cronometraje.
- CA2: Un estado distinto de NORMAL anula la marca.

**HU-061** (M) — Como *responsable de resultados de atletismo*, quiero registrar tiempos de pista e intentos de campo con viento, para obtener la mejor marca automáticamente. *(RF-016 · P06)*
- CA1: La mejor marca se calcula de los intentos válidos; los nulos se muestran con «X».

**HU-062** (M) — Como *responsable de resultados de combate*, quiero registrar asaltos y puntuaciones, para determinar al ganador de karate, kickboxing y wushu. *(RF-014)*

## EP-11 / EP-12 — Clasificación, medallero y récords

**HU-070** (M) — Como *visitante*, quiero ver la clasificación general por puntaje, para saber qué escuela lidera los juegos. *(RF-017 · RN-019 · P07)*
- CA1: Sin regla de puntuación aprobada, la tabla no se publica y se muestra el aviso «pendiente de aprobación».

**HU-071** (M) — Como *visitante*, quiero ver el medallero separado del puntaje, con podio y filtros, para comparar escuelas por medallas. *(RF-018 · RN-018 · P08)*
- CA1: Solo cuenta resultados publicados; los anulados se excluyen.

**HU-072** (S) — Como *visitante*, quiero ver los récords por prueba, para saber si se superó una marca. *(RF-021 · RN-028)*
- CA1: Los récords se muestran «por validar» hasta que la organización los confirme.

## EP-13 — Reportes

**HU-080** (M) — Como *organizador*, quiero descargar los reportes oficiales en Word y PDF con su versión, para entregarlos a las autoridades. *(RF-031 · RN-024)*
- CA1: Cada documento indica edición, fecha de generación, versión de datos y etiqueta «DEMOSTRATIVO» si aplica.

## EP-16 — Monitoreo

**HU-090** (S) — Como *administrador general*, quiero ver el consumo de cuotas de Cloudflare con alertas al 50/75/90 %, para evitar caídas por límites del plan gratuito. *(RF-035 · P10)*
