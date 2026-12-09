# Plan — Catálogo

- Reutiliza la infraestructura del Sprint 3: middlewares `identidad`, `exigir`, `idempotente` y la escritura atómica (cambio + auditoría + respuesta idempotente).
- Generaliza el puerto de escritura: `ejecutarAtomico(cambios, escritura)` con cambios descritos como comandos del adaptador, para no crear un método por entidad.
- Migración 0003 con `ALTER TABLE escuela ADD origen`, tablas `rama` (enum en columna), `categoria`, `prueba`, `competencia`, `jornada`.
- Seed separado y re-ejecutable (`INSERT OR IGNORE`) para local y staging; producción lo aplicará solo tras validar PV-10.
- Web: tablas simples con filtros; formularios con validación de contratos y envío de `Idempotency-Key` generado por pestaña.
