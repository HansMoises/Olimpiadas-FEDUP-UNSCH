/**
 * Entorno de compilación (Sprint 13). La web se compila por entorno: `VITE_ENTORNO=production` excluye
 * los datos demostrativos de la portada (RN-026). Local y staging los conservan, etiquetados.
 */
export const ENTORNO = ((import.meta.env['VITE_ENTORNO'] as string | undefined) ?? 'local') as
  'local' | 'staging' | 'production';
export const DEMOSTRATIVOS_PERMITIDOS = ENTORNO !== 'production';
