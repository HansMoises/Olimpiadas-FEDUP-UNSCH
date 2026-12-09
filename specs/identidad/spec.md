# Spec — Identidad, RBAC, auditoría y panel (EP-02, Sprint 3)

## Objetivo
Que solo el personal autorizado opere el panel, cada uno con el mínimo privilegio, y que toda operación crítica quede auditada de forma inmutable e idempotente.

## Alcance
1. **Identidad (ADR-004, Cloudflare Access).** La API confía solo en el JWT `Cf-Access-Jwt-Assertion`, verificado contra las claves públicas del equipo de Access (firma RS256, `aud` y `iss` del equipo, expiración). Sin JWT válido → 401.
   - Desarrollo local y pruebas: un verificador simulado que acepta la cabecera `X-Dev-Usuario`. **Solo existe si `APP_ENV = local`**; en staging/producción la configuración lo rechaza al arrancar.
2. **Usuarios y roles.** Un usuario (correo institucional) tiene asignaciones `{ rol, alcance }` donde el alcance puede ser global, por escuela o por disciplina. Roles: `ADMIN`, `ORGANIZADOR`, `COORDINADOR`, `DELEGADO`, `REGISTRADOR`, `VALIDADOR`, `COMUNICACIONES`. El visitante no tiene cuenta.
   - Un correo autenticado por Access pero sin asignaciones activas → 403.
3. **Autorización.** Matriz de permisos pura en el dominio: `puede(usuario, permiso, recurso)` respeta el alcance. Se aplica en el backend en cada ruta (RN-021).
4. **Auditoría.** Toda mutación registra usuario, acción, entidad, antes/después, motivo, IP truncada y clave de idempotencia (RF-033). La tabla ya es inmutable (migración 0001).
5. **Idempotencia (RN-029).** Las mutaciones exigen `Idempotency-Key` (UUID). Repetir la clave con el mismo cuerpo devuelve la respuesta original; con otro cuerpo → 409.
6. **Endpoints**: `GET /api/v1/admin/yo` (identidad y roles), `GET /api/v1/admin/panel` (KPI), `GET /api/v1/admin/auditoria` (paginado, solo ADMIN), `POST /api/v1/admin/usuarios/{id}/roles` y `DELETE …/roles/{asignacionId}` (solo ADMIN, auditados, idempotentes).
7. **Web**: panel (P10) con los KPI y la actividad reciente desde la API; página «Sin acceso» para 401/403.

## Fuera de alcance
MFA propio (lo da el IdP de Access), gestión de usuarios con UI completa (Sprint 4), activación de Zero Trust en la cuenta (requiere autorización aparte).

## Criterios de aceptación
- CA1: Sin JWT o con JWT inválido/caducado/de otra audiencia → 401 (pruebas con claves generadas en el test).
- CA2: `X-Dev-Usuario` es ignorado si `APP_ENV ≠ local`.
- CA3: Un coordinador de futsal no tiene permiso sobre natación; un ADMIN tiene todo (pruebas de la matriz).
- CA4: Asignar un rol crea un registro de auditoría con `antes`/`despues`; repetir la misma clave no duplica nada.
- CA5: Misma `Idempotency-Key` con cuerpo distinto → 409.
- CA6: `GET /admin/auditoria` responde 403 a un no-ADMIN.
- CA7: El panel web muestra los KPI de la API y la etiqueta «Datos demostrativos».

## Trazabilidad
EP-02 · RF-027/028/032/033 · RN-016/021/029/032 · HU-010/011/012/013 · CU-05/CU-15 · P09 v2/P10 · ADR-004.
