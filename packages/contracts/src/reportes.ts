import { z } from 'zod';

/** Registro de la emisión de un reporte (RN-024): el servidor asigna el código y audita al responsable. */
export const EmitirReporteSchema = z.object({
  reporteId: z.string().regex(/^[a-z0-9-]{3,40}$/),
  titulo: z.string().trim().min(3).max(120),
  formato: z.enum(['docx', 'pdf']),
  tipo: z.enum(['OFICIAL', 'INFORMATIVO']),
  /** Filtros legibles aplicados: [["Escuela", "Ingeniería Civil"]]. */
  filtros: z.array(z.tuple([z.string().max(40), z.string().max(120)])).max(6),
  versionDatos: z.number().int().positive(),
});

export const EmisionSchema = z.object({
  codigo: z.string(),
  emisor: z.string(),
  emitidoEn: z.iso.datetime(),
});
export type EmisionRegistrada = z.infer<typeof EmisionSchema>;
