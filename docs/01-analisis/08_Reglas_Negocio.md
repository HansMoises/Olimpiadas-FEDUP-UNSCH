# 08 — Reglas de negocio (preliminares)

Estados: **C-S** = confirmada por el solicitante (pendiente de ratificación oficial de FEDUP UNSCH) · **P** = propuesta técnica · **PV** = pendiente de validación con reglamento oficial.
Ninguna regla es una norma oficial de FEDUP UNSCH mientras no tenga la referencia del documento que la respalda.

| ID | Regla | Estado |
|---|---|---|
| RN-001 | Cada edición tiene un identificador único | P |
| RN-002 | Las fechas de cada edición son configurables por el administrador | C-S |
| RN-003 | La edición 2027 tiene 8 días de actividades | C-S |
| RN-004 | El día 1 corresponde a la inauguración | C-S |
| RN-005 | El día 2 comienza la fase de grupos | C-S |
| RN-006 | El último día corresponde a finales, premiación y clausura | C-S |
| RN-007 | Cada deportista pertenece a exactamente una escuela profesional por edición | C-S |
| RN-008 | Las restricciones de inscripción (cupos, disciplinas por deportista, requisitos académicos) dependen del reglamento | PV |
| RN-009 | Un equipo se asocia a una edición, una escuela y una disciplina-modalidad-categoría | C-S |
| RN-010 | No se permiten inscripciones duplicadas incompatibles (mismo deportista en dos equipos de la misma competencia) | C-S |
| RN-011 | No se permiten conflictos de programación (sede, horario, participante, descanso mínimo) sin una resolución autorizada y auditada | C-S |
| RN-012 | Las reglas de clasificación son configurables por disciplina | C-S |
| RN-013 | Las reglas de desempate están versionadas; un cálculo publicado referencia la versión usada | C-S |
| RN-014 | Los resultados oficiales requieren validación | C-S |
| RN-015 | Los resultados publicados no se modifican sin autorización; la corrección crea una nueva versión | C-S |
| RN-016 | Toda corrección queda auditada con su motivo | C-S |
| RN-017 | Las estadísticas se calculan solo con resultados válidos (validados o publicados) | C-S |
| RN-018 | El medallero se actualiza solo con resultados oficiales publicados | C-S |
| RN-019 | La clasificación general usa el reglamento de puntuación aprobado; sin regla aprobada, no se publica | C-S / PV (fórmula) |
| RN-020 | Los visitantes consultan sin autenticarse | C-S |
| RN-021 | Las operaciones administrativas requieren permisos validados en el backend | C-S |
| RN-022 | Las ediciones cerradas son de solo lectura y conservan el historial | C-S |
| RN-023 | Los resultados anulados se excluyen de las estadísticas, clasificaciones y medallero, y la exclusión queda auditada | C-S |
| RN-024 | Los documentos oficiales identifican su versión | C-S |
| RN-025 | Toda publicación muestra la fecha de su última actualización | C-S |
| RN-026 | Los datos demostrativos se almacenan en entornos y bases separadas y nunca llegan a producción | C-S |
| RN-027 | Tiempos en centésimas de segundo (entero) y distancias en milímetros (entero); la precisión de cronometraje (manual o electrónico) se registra por prueba | P |
| RN-028 | Solo se comparan marcas de la misma prueba, sexo, categoría y condiciones (p. ej. longitud de piscina) | C-S |
| RN-029 | Las operaciones críticas (registrar, validar o publicar un resultado) son idempotentes mediante una clave de idempotencia | C-S |
| RN-030 | Los datos personales privados no forman parte de las publicaciones públicas | C-S |
| RN-031 | Las estadísticas individuales detalladas solo se habilitan por disciplina si hay un responsable de registro asignado | P (del prompt §11) |
| RN-032 | Separación de funciones: el usuario que registra un resultado no puede validarlo | P |
| RN-033 | Los sorteos registran la semilla, el algoritmo, la versión, los participantes y los responsables; el resultado es reproducible | P |
| RN-034 | Los estados de participación individuales son DNS (no presentado), DNF (no terminó), DQ (descalificado) y RET (retiro) | P |
| RN-035 | Walkover (W.O.): el marcador asignado depende del reglamento de cada deporte | PV |
| RN-036 | Las fechas se almacenan en UTC (ISO 8601) y se muestran en `America/Lima` | P |
