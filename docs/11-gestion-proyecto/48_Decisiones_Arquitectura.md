# 48 — Registro de decisiones (ADR)

Estados: **Aceptada** · **Propuesta** (requiere aprobación del solicitante) · **Reemplazada**.

| ADR | Fecha | Decisión | Estado |
|---|---|---|---|
| ADR-001 | 2026-12-09 | Despliegue serverless en Cloudflare; monolito modular con núcleo hexagonal (`domain` y `application` sin dependencias de infraestructura). Sin microservicios | Propuesta |
| ADR-002 | 2026-12-09 | Lectura pública mediante instantáneas JSON versionadas: R2 + CDN como vía principal y Static Assets como respaldo. La consulta pública nunca pasa por un Worker (ver doc 30). **Condición del solicitante (2026-12-09):** R2 se activa solo si no exige registrar un método de pago; si lo exige, se usa Static Assets como vía principal | Aceptada con condición |
| ADR-003 | 2026-12-09 | Tiempos en centésimas de segundo y distancias en milímetros, ambos como `INTEGER` | Aceptada (bajo riesgo) |
| ADR-004 | 2026-12-09 | Identidad de administradores. Opciones: (a) Cloudflare Access/Zero Trust Free (hasta 50 usuarios, con IdP como Google o correo OTP) delante de `/admin` y `/api/v1/admin`, más RBAC propio en D1; (b) biblioteca de autenticación compatible con Workers (p. ej. Better Auth) con MFA TOTP. Preferencia: (a), porque evita implementar autenticación propia | **Aceptada (2026-12-09): opción (a) Cloudflare Access.** Implementada en staging el 2026-12-09: Zero Trust Free sin método de pago, IdP PIN por correo |
| ADR-005 | 2026-12-09 | Resultados casi en tiempo real mediante polling adaptativo del manifiesto; sin WebSockets para el público | Aceptada |
| ADR-006 | 2026-12-09 | Reportes Word y PDF generados en el navegador (`docx`, `jsPDF` + AutoTable) para no consumir CPU de Workers | Propuesta (verificar licencias en el Sprint 9) |
| ADR-007 | 2026-12-09 | Monorepo con npm workspaces: `apps/web`, `apps/api`, `packages/{domain,contracts,database}`. Se omiten `application`, `ui` y `shared` como paquetes separados hasta que hagan falta (YAGNI) | **Aceptada (2026-12-09)** al aprobar el plan del Sprint 2 |
| ADR-008 | 2026-12-09 | CLI: `cf` para inspeccionar la cuenta y el DNS (regla global del usuario mientras no exista configuración de Wrangler); Wrangler como devDependency local cuando se cree `wrangler.jsonc` | Aceptada |
| ADR-009 | 2026-12-09 | Cálculos deportivos (tablas, desempates, puntajes) como funciones puras del dominio, parametrizadas por una `ReglaCompeticion` versionada. Ninguna fórmula queda codificada como definitiva | Aceptada |
| ADR-010 | 2026-12-09 | KV no se usa inicialmente. Su límite de 1 000 escrituras/día lo hace inadecuado para publicar resultados en vivo; se reevaluará si aparece un caso concreto | Aceptada |
| ADR-011 | 2026-12-09 | Logotipos: se usan marcadores con iniciales hasta recibir los archivos oficiales. Nunca se redibujan ni se recolorean escudos | Aceptada |
| ADR-012 | 2026-12-09 | Datos personales de deportistas (Ley 29733, decisiones del solicitante). (1) **Publicación**: nombre y apellido solo con consentimiento registrado y revocable; sin él, «Deportista de [Escuela]». (2) **Identificador privado**: código de matrícula UNSCH, sin DNI (minimización); nunca se publica. (3) **Registro**: lo hacen los delegados de cada escuela (rol DELEGADO con alcance de escuela) y la organización aprueba cada inscripción. La auditoría registra quién y qué campos cambiaron, **no los valores personales**. La baja anonimiza los datos sin romper los resultados. El texto del consentimiento lo valida asesoría legal (PV-11) | **Aceptada (2026-12-09)** |
