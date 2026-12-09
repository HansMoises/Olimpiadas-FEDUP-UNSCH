import type { AlmacenInstantaneas } from '../aplicacion/puertos';

/** Instantáneas públicas en R2 (ADR-002). */
export function almacenR2(bucket: R2Bucket): AlmacenInstantaneas {
  return {
    async guardar(clave, cuerpo, cacheControl) {
      await bucket.put(clave, cuerpo, {
        httpMetadata: { contentType: 'application/json; charset=utf-8', cacheControl },
      });
    },
    async leer(clave) {
      const o = await bucket.get(clave);
      return o ? { cuerpo: o.body, etag: o.httpEtag } : null;
    },
  };
}
