import { z } from 'zod';

/**
 * `manifest.json` de las instantáneas públicas (ADR-002, doc 30).
 * TTL corto; apunta a `datos.v{version}.json`, que es inmutable.
 */
export const ManifiestoSchema = z.object({
  edicion: z.string().min(1),
  version: z.number().int().positive(),
  publicadoEn: z.iso.datetime(),
  archivo: z.string().regex(/^datos\.v\d+\.json$/),
  /** `true` cuando el contenido es demostrativo (RN-026); el portal muestra la etiqueta. */
  demostrativo: z.boolean(),
});
export type Manifiesto = z.infer<typeof ManifiestoSchema>;
