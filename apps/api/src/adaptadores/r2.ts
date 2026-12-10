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
    async eliminarAnteriores(edicionId, versionVigente) {
      const claves: string[] = [];
      let cursor: string | undefined;
      do {
        const r = await bucket.list({
          prefix: `${edicionId}/datos.v`,
          ...(cursor ? { cursor } : {}),
        });
        for (const o of r.objects) {
          const v = Number(/datos\.v(\d+)\.json$/.exec(o.key)?.[1]);
          if (Number.isSafeInteger(v) && v < versionVigente) claves.push(o.key);
        }
        cursor = r.truncated ? r.cursor : undefined;
      } while (cursor);
      if (claves.length) await bucket.delete(claves);
      return claves.length;
    },
  };
}
