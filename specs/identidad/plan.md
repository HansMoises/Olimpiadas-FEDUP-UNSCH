# Plan — Identidad

- **Dominio** (`packages/domain/src/identidad`): tipos `Rol`, `Alcance`, `Asignacion`, `Permiso`; matriz `PERMISOS_POR_ROL`; función pura `puede()`.
- **Contratos**: esquemas de `yo`, `panel`, `auditoria` y del cuerpo de asignación de rol.
- **Base de datos**: migración 0002 con `usuario`, `asignacion_rol` (revocable, nunca se borra) e `idempotencia` (clave, huella del cuerpo, respuesta, caducidad 24 h).
- **API** (hexagonal):
  - Puertos en `apps/api/src/aplicacion/puertos.ts`: `VerificadorIdentidad`, `UsuarioRepo`, `Auditoria`, `RegistroIdempotencia`, `Reloj`.
  - Adaptadores: `access.ts` (JWT con `jose` y JWKS remoto en caché), `dev.ts` (cabecera local), `d1/*.ts` (Drizzle), `memoria/*.ts` (pruebas).
  - Middleware Hono: identidad → carga de asignaciones → `c.var.usuario`; `exigir(permiso)`; `idempotente()`.
- **Web**: cliente `fetch` tipado con los contratos; `LayoutAdmin` consulta `/admin/yo`; página de panel.
- **Configuración**: `ACCESS_TEAM_DOMAIN` y `ACCESS_AUD` como variables (no secretas) del entorno staging, vacías hasta activar Zero Trust. Si faltan en staging/producción, la API responde 503 en `/admin/*` (falla cerrada).
