import { crearApp } from './app';
import { auditarRespaldo, respaldarD1 } from './adaptadores/respaldo';

const app = crearApp();

export default {
  fetch: app.fetch,
  /** Cron diario 00:00 UTC (19:00 Lima, al reiniciarse las cuotas): respaldo de D1 en el bucket privado. */
  async scheduled(_evento, env, ctx) {
    const bucket = (env as unknown as { RESPALDOS?: R2Bucket }).RESPALDOS;
    if (!bucket) return;
    ctx.waitUntil(
      (async () => {
        const ahora = new Date();
        const info = await respaldarD1(env.DB, bucket, ahora);
        await auditarRespaldo(env.DB, info, 'sistema-respaldo', ahora);
      })(),
    );
  },
} satisfies ExportedHandler<Env>;
