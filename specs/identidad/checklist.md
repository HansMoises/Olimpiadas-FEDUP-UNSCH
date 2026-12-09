# Checklist — Identidad

- [x] Falla cerrada: sin configuración de Access, `/admin/*` nunca queda abierto en staging/producción
- [x] El atajo de desarrollo solo funciona con `APP_ENV = local`
- [x] Ningún token ni clave en el repositorio ni en los logs
- [x] Toda mutación exige `Idempotency-Key` y queda auditada
- [x] Las asignaciones de rol se revocan, no se borran
- [x] La IP se guarda truncada
- [x] Mensajes de error sin detalles internos
- [x] typecheck, lint y pruebas en verde
