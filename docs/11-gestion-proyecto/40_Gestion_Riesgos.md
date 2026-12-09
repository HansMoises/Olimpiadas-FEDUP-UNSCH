# 40 — Matriz de riesgos inicial

Probabilidad e impacto en escala 1–5. Nivel = P × I (≥ 15 alto, 8–14 medio, ≤ 7 bajo). Responsable: S = solicitante, E = equipo técnico, F = FEDUP UNSCH.

| ID | Riesgo | P | I | Nivel | Resp. | Prevención | Contingencia | Estado |
|---|---|---|---|---|---|---|---|---|
| R-01 | Tráfico mayor al esperado agota la cuota de Workers | 4 | 5 | 20 | E | Lectura pública sin Worker (ADR-002); `fail open` estudiado | Modo degradado con la última instantánea estática | Abierto |
| R-02 | Otros proyectos de la cuenta (Mesa Maestra) consumen cuota compartida | 3 | 4 | 12 | S/E | Medir el consumo actual (PV-15); alertas 50/75/90 % | Pausar funciones secundarias | Abierto |
| R-03 | Faltan los reglamentos oficiales y la fórmula de puntuación | 4 | 4 | 16 | F | Reglas configurables (ADR-009); solicitud temprana (PV-02/03) | No publicar la clasificación general hasta su aprobación (RN-019) | Abierto |
| R-04 | Resultados incorrectos publicados | 3 | 5 | 15 | F/E | Doble control (RN-032); validación; idempotencia | Corrección versionada y auditada (RN-015/016) | Abierto |
| R-05 | Conectividad débil en las sedes | 4 | 3 | 12 | E | PWA; formularios ligeros | Borradores locales con sincronización idempotente (a evaluar) | Abierto |
| R-06 | Programación conflictiva o reprogramaciones frecuentes | 4 | 3 | 12 | F | Detección automática de conflictos (RF-010) | Comunicado y notificación de cambio | Abierto |
| R-07 | Acceso no autorizado al panel | 2 | 5 | 10 | E | Access/MFA, RBAC en el backend, Turnstile, auditoría | Revocar sesiones; restaurar desde auditoría | Abierto |
| R-08 | Pérdida de datos | 2 | 5 | 10 | E | Time Travel D1 (7 días) y exportaciones diarias verificadas | Restauración probada | Abierto |
| R-09 | Error de despliegue durante las finales | 2 | 5 | 10 | E | Congelar despliegues en D8; staging; smoke tests | Rollback de versión de Worker | Abierto |
| R-10 | Faltan logotipos oficiales | 5 | 2 | 10 | S/F | Solicitud formal (PV-07–09) | Marcadores con iniciales (ADR-011) | **Materializado** (búsqueda sin resultados) |
| R-11 | Faltan datos históricos de las 17 ediciones | 5 | 2 | 10 | F | Solicitud a archivo (PV-10) | El historial muestra «información no disponible» | Abierto |
| R-12 | Dependencias vulnerables o abandonadas | 3 | 3 | 9 | E | Dependabot, `npm audit`, versiones fijadas | Reemplazo de la dependencia | Abierto |
| R-13 | No hay personal para registrar resultados en las sedes | 3 | 4 | 12 | F | Definir responsables (PV-13); formularios rápidos | Registro diferido desde la mesa central | Abierto |
| R-14 | Costos no previstos (activación de R2 o excedentes) | 2 | 3 | 6 | S | Sin facturación sin autorización; alertas | Volver a la opción A (Static Assets) | Abierto |
| R-15 | Publicación de datos personales sin base legal | 2 | 5 | 10 | F/E | Minimización; consentimiento (PV-11) | Retirar la publicación y notificar | Abierto |
| R-16 | Retrasos en el cronograma de desarrollo | 3 | 4 | 12 | S/E | Priorización MoSCoW; MVP en el Sprint 8 | Recortar las funciones Could | Abierto |
| R-17 | Subdominio de dos niveles sin certificado en Free | 2 | 2 | 4 | E | Probar el Custom Domain | Usar `olimpiadas-dev.mesa-maestra.site` | Abierto |
| R-18 | Cambios de cuotas o precios de Cloudflare (p. ej. R2 en 2027-01-01, Observability en 2026-12-01) | 3 | 2 | 6 | E | Revisar la documentación antes del Sprint 12 | Ajustar el presupuesto | Abierto |
| R-19 | Las verificaciones 2 (Cache Rule de R2) y 4 (k6) del doc 30 quedaron diferidas al cerrar el Sprint 2; la capacidad de usuarios sigue sin estar comprobada | Media | Alta | Completarlas antes del hito H3; requieren autorizar el DNS `olimpiadas-dev` y la instalación de k6 |
| R-20 | Activar Cloudflare Zero Trust (Access) podría pedir un método de pago incluso en el plan Free de 50 usuarios | Media | Media | Verificarlo al inicio del Sprint 3; si lo pide, consultar al solicitante o usar la opción (b) de ADR-004 |

