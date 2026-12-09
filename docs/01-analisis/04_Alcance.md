# 04 — Alcance

## Dentro del alcance (versión 1, edición 2027)
- **Plataforma pública:** M01–M05, M09, M10, M12–M28 (inicio, escuelas, disciplinas, grupos, programación, resultados, encuentros, eliminatorias, competencias individuales, natación, atletismo, combate, clasificación, medallero, estadísticas, deportistas, récords, historial, sedes, noticias, galería, reglamentos).
- **Plataforma administrativa:** M06–M08, M11, M29–M37 (ediciones, inscripciones, sorteos, fixture, autenticación, dashboard, registro, validación y publicación, reportes, usuarios y permisos, auditoría, notificaciones, monitoreo).
- **Multi-edición:** el modelo soporta ediciones futuras sin reconstruir el sistema.
- **Reportes:** Word (.docx) y PDF, generados preferentemente en el navegador.
- **PWA:** consulta sin conexión de la última información descargada.
- **Infraestructura:** Cloudflare Free con el subdominio `olimpiadas.mesa-maestra.site` (previa autorización de DNS).

## Fuera del alcance inicial (Won't Have)
App nativa, transmisión de video propia, microservicios, Kubernetes, blockchain, IA decorativa, infraestructura de pago, WebSockets masivos para el público.

## Supuestos
- Los reglamentos, las fechas, las sedes y la fórmula de puntuación los entregará FEDUP UNSCH. Hasta entonces se usan datos demostrativos etiquetados.
- Habrá personal designado para registrar los resultados en cada sede. Si no existe, las estadísticas detalladas quedan deshabilitadas (RN-031).
- Las sedes tienen conectividad móvil intermitente.

## Exclusiones de datos
No se publican DNI, domicilio, teléfono, información médica ni documentos privados.

## Limitaciones conocidas
- Las cuotas gratuitas son por cuenta y se comparten con otros proyectos del usuario, como Mesa Maestra.
- Los resultados son «casi en tiempo real» (polling de 30–60 s), no instantáneos.
- La capacidad de usuarios concurrentes no se garantiza hasta medirla con k6.
