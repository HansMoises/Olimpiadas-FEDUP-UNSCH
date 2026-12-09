-- Reglas de competición PROPUESTAS (spec resultados). No son oficiales: dependen del reglamento (PV-04).
-- La tabla pública muestra «Reglas de puntuación pendientes de validación» mientras estado = 'PROPUESTA'.
-- Re-ejecutable (INSERT OR IGNORE). Aplicar después de catalogo-2027.sql.
INSERT OR IGNORE INTO `regla_competicion`
  (`id`, `disciplina_id`, `version`, `formato`, `puntos_victoria`, `puntos_empate`, `puntos_derrota`, `permite_empate`, `desempates`, `estado`)
VALUES
  ('regla-futsal-v1', 'dis-futsal', 1, 'GOLES', 3, 1, 0, 1, '["PUNTOS","DIFERENCIA","A_FAVOR","ENFRENTAMIENTO_DIRECTO"]', 'PROPUESTA'),
  ('regla-futbol-v1', 'dis-futbol', 1, 'GOLES', 3, 1, 0, 1, '["PUNTOS","DIFERENCIA","A_FAVOR","ENFRENTAMIENTO_DIRECTO"]', 'PROPUESTA'),
  ('regla-basquetbol-v1', 'dis-basquetbol', 1, 'PUNTOS', 2, 0, 1, 0, '["PUNTOS","ENFRENTAMIENTO_DIRECTO","DIFERENCIA","A_FAVOR"]', 'PROPUESTA'),
  ('regla-voley-v1', 'dis-voley', 1, 'SETS', 2, 0, 1, 0, '["PUNTOS","DIFERENCIA","A_FAVOR","ENFRENTAMIENTO_DIRECTO"]', 'PROPUESTA'),
  ('regla-fronton-v1', 'dis-fronton', 1, 'SETS', 2, 0, 1, 0, '["PUNTOS","DIFERENCIA","A_FAVOR","ENFRENTAMIENTO_DIRECTO"]', 'PROPUESTA');
