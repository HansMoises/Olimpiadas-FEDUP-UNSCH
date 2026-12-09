-- DATOS DEMOSTRATIVOS (RN-026). Solo para entornos locales y de staging.
-- No es una migración: se aplica solo con `npm run db:seed:local` (wrangler d1 execute --local). CI verifica que producción no tenga filas con es_demo = 1.
-- Las 7 disciplinas colectivas y 8 individuales oficiales se cargan desde la configuración validada (PV-02).
INSERT INTO `edicion` (`id`, `numero`, `anio`, `nombre`, `estado`, `es_demo`)
VALUES ('ed-2027', 18, 2027, '18° Juegos Inter Escuelas 2027 FEDUP UNSCH', 'BORRADOR', 1);
INSERT INTO `sede` (`id`, `nombre`, `es_demo`) VALUES
  ('sede-a', 'Sede A', 1), ('sede-b', 'Sede B', 1), ('sede-c', 'Sede C', 1), ('sede-d', 'Sede D', 1);
INSERT INTO `escuela` (`id`, `codigo`, `nombre`, `es_demo`) VALUES
  ('esc-demo-01', 'DEMO-01', 'Escuela demostrativa 01', 1),
  ('esc-demo-02', 'DEMO-02', 'Escuela demostrativa 02', 1),
  ('esc-demo-03', 'DEMO-03', 'Escuela demostrativa 03', 1),
  ('esc-demo-04', 'DEMO-04', 'Escuela demostrativa 04', 1);

-- Usuarios demostrativos para desarrollo local (identidad simulada con la cabecera X-Dev-Usuario).
INSERT INTO `usuario` (`id`, `correo`, `nombre`) VALUES
  ('usr-demo-admin', 'admin@fedup.demo', 'Administrador demo'),
  ('usr-demo-registra', 'registra@fedup.demo', 'Registrador demo'),
  ('usr-demo-valida', 'valida@fedup.demo', 'Validador demo'),
  ('usr-demo-nuevo', 'nuevo@fedup.demo', 'Usuario sin rol');
INSERT INTO `asignacion_rol` (`id`, `usuario_id`, `rol`, `alcance_tipo`, `alcance_id`, `otorgada_por`) VALUES
  ('asg-demo-1', 'usr-demo-admin', 'ADMIN', 'GLOBAL', NULL, 'semilla'),
  ('asg-demo-2', 'usr-demo-registra', 'REGISTRADOR', 'GLOBAL', NULL, 'semilla'),
  ('asg-demo-3', 'usr-demo-valida', 'VALIDADOR', 'GLOBAL', NULL, 'semilla');
