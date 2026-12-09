# 06/07 — Requisitos preliminares (funcionales y no funcionales)

> Preliminares (Sprint 0). Se refinan en historias de usuario y specs por módulo. Prioridad MoSCoW: M = Must, S = Should, C = Could.

## 1. Requisitos funcionales

| ID | Requisito | Módulo | Prio |
|---|---|---|---|
| RF-001 | Portada con identidad institucional, indicadores, competencias del día, próximos encuentros, últimos resultados, clasificación y medallero resumidos | M01 | M |
| RF-002 | Directorio de las 31 escuelas con buscador y filtros | M02 | M |
| RF-003 | Perfil de escuela: delegación, equipos, programación, resultados, medallas, puntaje e historial | M03 | M |
| RF-004 | Catálogo de disciplinas colectivas e individuales con modalidades, categorías y pruebas configurables sin cambios de código | M04/M05 | M |
| RF-005 | Crear, configurar, abrir, cerrar y archivar ediciones con fechas configurables | M06 | M |
| RF-006 | Registrar delegaciones, deportistas y equipos con validación de requisitos y control de duplicados | M07 | M |
| RF-007 | Sorteos auditables con semilla registrada y resultado reproducible | M08 | M |
| RF-008 | Fase de grupos con tablas calculadas según las reglas de cada deporte | M09 | M |
| RF-009 | Programación con vistas diaria, semanal y mensual, agenda y filtros (escuela, disciplina, categoría, sede, fase, fecha) | M10 | M |
| RF-010 | Generación de fixture (todos contra todos, eliminación directa, mixto) con detección de conflictos de sede, horario y descanso | M11 | M |
| RF-011 | Centro de resultados con estados provisional, validado y publicado y la fecha de actualización | M12 | M |
| RF-012 | Detalle de encuentro con marcador adaptado al deporte, plantillas, eventos y deportista destacado | M13 | M |
| RF-013 | Llaves eliminatorias que muestran solo las rondas aplicables | M14 | S |
| RF-014 | Competencias individuales: series, carriles, combates, asaltos, puntuaciones, tiempos y marcas | M15/M18 | M |
| RF-015 | Centro de natación: pruebas por estilo y distancia, series, carriles, parciales, relevos, finales, récords y piscina gráfica | M16 | M |
| RF-016 | Centro de atletismo: pista y campo, series, carriles, intentos, marcas y estados DQ/DNF/DNS | M17 | M |
| RF-017 | Clasificación general por puntaje según la regla de puntuación versionada y aprobada | M19 | M |
| RF-018 | Medallero separado de la clasificación, con podio y filtros | M20 | M |
| RF-019 | Estadísticas y rankings por deporte | M21 | S |
| RF-020 | Perfil de deportista con datos mínimos públicos | M22 | S |
| RF-021 | Récords por edición, disciplina, categoría y prueba | M23 | S |
| RF-022 | Historial de ediciones, solo con datos verificados | M24 | S |
| RF-023 | Sedes con mapa y programación | M25 | S |
| RF-024 | Noticias y comunicados, incluidos los cambios de programación | M26 | S |
| RF-025 | Galería con enlaces a recursos autorizados | M27 | C |
| RF-026 | Biblioteca de reglamentos versionados | M28 | S |
| RF-027 | Autenticación con MFA para roles críticos, revocación de sesiones y recuperación | M29 | M |
| RF-028 | Dashboard administrativo con pendientes, alertas y actividad | M30 | M |
| RF-029 | Formularios de resultados especializados por deporte | M31 | M |
| RF-030 | Flujo Borrador → Pendiente → Rechazado/Validado → Publicado → Corregido | M32 | M |
| RF-031 | 26 reportes institucionales en Word y PDF | M33 | M |
| RF-032 | Gestión de usuarios, roles y permisos con alcance por escuela y disciplina | M34 | M |
| RF-033 | Auditoría inmutable de las operaciones críticas | M35 | M |
| RF-034 | Notificaciones (cambios de horario, resultados publicados, comunicados) | M36 | C |
| RF-035 | Panel de monitoreo operativo con consumo de cuotas y estado de publicación | M37 | S |
| RF-036 | Publicación de instantáneas públicas JSON versionadas con manifiesto | Transversal | M |
| RF-037 | Favoritos, calendario personalizado, comparadores, tarjetas compartibles y QR | Innovación | C |
| RF-038 | Modo claro y oscuro, buscador global y selector de edición | Transversal | S |

## 2. Requisitos no funcionales

| ID | Atributo | Requisito medible (preliminar) |
|---|---|---|
| RNF-001 | Rendimiento | LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1 (p75 móvil, 4G simulado) |
| RNF-002 | Eficiencia | La consulta pública no invoca Workers ni D1 en la ruta caliente |
| RNF-003 | Escalabilidad | Escenarios de 1k a 100k visitantes/día evaluados con k6 antes de declarar capacidad |
| RNF-004 | Disponibilidad | Modo degradado: la UI estática y la última instantánea siguen accesibles si fallan la API o D1 |
| RNF-005 | Frescura | Resultado publicado visible al público en ≤ 2 min (meta a medir) |
| RNF-006 | Seguridad | OWASP Top 10 / API Top 10; permisos validados en el backend; CSP, HSTS y cookies HttpOnly, Secure y SameSite |
| RNF-007 | Privacidad | Ley 29733: minimización; ningún dato sensible en instantáneas públicas |
| RNF-008 | Accesibilidad | WCAG 2.2 AA; axe-core sin violaciones críticas; objetivos táctiles ≥ 24 px (recomendado 44 px) |
| RNF-009 | Integridad | Tiempos y marcas en enteros; operaciones críticas idempotentes; validación previa a la publicación |
| RNF-010 | Auditabilidad | 100 % de las correcciones y publicaciones registradas con usuario, fecha y motivo |
| RNF-011 | Mantenibilidad | Dominio independiente de la infraestructura; cobertura ≥ 90 % en algoritmos deportivos |
| RNF-012 | Recuperación | RPO ≤ 24 h (≤ 1 h en competencia, vía export y Time Travel de 7 días); RTO a definir tras las pruebas |
| RNF-013 | Portabilidad | Migrable a un dominio institucional cambiando solo la configuración |
| RNF-014 | i18n | `es-PE` por defecto; catálogos de textos externalizados; zona `America/Lima` |
| RNF-015 | Costo | S/ 0 adicional; alertas al 50 %, 75 % y 90 % de las cuotas |
| RNF-016 | Compatibilidad | Últimas 2 versiones de Chrome, Edge, Firefox y Safari; Android Chrome e iOS Safari |

## 3. Roles iniciales (RBAC)
Visitante público · Administrador general · Organizador FEDUP UNSCH · Coordinador de disciplina · Delegado de escuela · Responsable de resultados · Responsable de validación · Responsable de comunicaciones.
La matriz detallada de permisos se elabora en el Sprint 3 (`23_Matriz_Roles_Permisos.md`). Principio de mínimo privilegio, con alcance por escuela y disciplina. **Separación de funciones:** quien registra un resultado no puede validarlo (RN-032, propuesta).
