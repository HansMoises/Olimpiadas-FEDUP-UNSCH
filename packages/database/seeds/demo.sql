-- DATOS DEMOSTRATIVOS (RN-026). Solo para entornos locales y de staging.
-- No es una migración: se aplica solo con `npm run db:seed:local` (wrangler d1 execute --local). CI verifica que producción no tenga filas con es_demo = 1.
-- La edición, las escuelas y el catálogo se cargan con seeds/catalogo-2027.sql (aplicar antes que este archivo).
INSERT INTO `sede` (`id`, `nombre`, `es_demo`) VALUES
  ('sede-a', 'Sede A', 1), ('sede-b', 'Sede B', 1), ('sede-c', 'Sede C', 1), ('sede-d', 'Sede D', 1);
-- Usuarios demostrativos para desarrollo local (identidad simulada con la cabecera X-Dev-Usuario).
INSERT INTO `usuario` (`id`, `correo`, `nombre`) VALUES
  ('usr-demo-admin', 'admin@fedup.demo', 'Administrador demo'),
  ('usr-demo-registra', 'registra@fedup.demo', 'Registrador demo'),
  ('usr-demo-valida', 'valida@fedup.demo', 'Validador demo'),
  ('usr-demo-delegado', 'delegado@fedup.demo', 'Delegado demo (Enfermería)'),
  ('usr-demo-nuevo', 'nuevo@fedup.demo', 'Usuario sin rol');
INSERT INTO `asignacion_rol` (`id`, `usuario_id`, `rol`, `alcance_tipo`, `alcance_id`, `otorgada_por`) VALUES
  ('asg-demo-1', 'usr-demo-admin', 'ADMIN', 'GLOBAL', NULL, 'semilla'),
  ('asg-demo-2', 'usr-demo-registra', 'REGISTRADOR', 'GLOBAL', NULL, 'semilla'),
  ('asg-demo-3', 'usr-demo-valida', 'VALIDADOR', 'GLOBAL', NULL, 'semilla'),
  ('asg-demo-4', 'usr-demo-delegado', 'DELEGADO', 'ESCUELA', 'esc-enfermeria', 'semilla');
