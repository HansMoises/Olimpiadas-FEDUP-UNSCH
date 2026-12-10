import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import { SaludSchema, type Salud } from '@unsch/contracts';
import { reposD1 } from './adaptadores/d1';
import { almacenR2 } from './adaptadores/r2';
import { clienteAnaliticas } from './adaptadores/analiticas';
import { verificadorAccess, verificadorDesarrollo } from './adaptadores/access';
import { rutasAdmin } from './http/rutasAdmin';
import { ErrorConflicto } from './aplicacion/puertos';
import type { Contexto, Dependencias } from './http/tipos';

export type { Dependencias } from './http/tipos';

/** Selección de adaptadores por entorno. Falla cerrada: fuera de local, sin Access configurado no hay acceso. */
export const dependenciasPorDefecto: Dependencias = {
  ahora: () => new Date(),
  generarId: () => crypto.randomUUID(),
  verificador: (env) => {
    if (env.APP_ENV === 'local') return verificadorDesarrollo();
    const vars = env as unknown as Record<string, unknown>;
    const dominio =
      typeof vars['ACCESS_TEAM_DOMAIN'] === 'string' ? vars['ACCESS_TEAM_DOMAIN'] : '';
    const aud = typeof vars['ACCESS_AUD'] === 'string' ? vars['ACCESS_AUD'] : '';
    return dominio && aud ? verificadorAccess({ dominioEquipo: dominio, audiencia: aud }) : null;
  },
  repos: (env) => reposD1(env.DB),
  almacen: (env) => (env.INSTANTANEAS ? almacenR2(env.INSTANTANEAS) : null),
  analiticas: (env) => {
    const vars = env as unknown as Record<string, unknown>;
    const token = vars['CF_ANALYTICS_TOKEN'];
    const cuenta = vars['CF_ACCOUNT_ID'];
    return typeof token === 'string' && token && typeof cuenta === 'string' && cuenta
      ? clienteAnaliticas(token, cuenta)
      : null;
  },
};

export function crearApp(deps: Dependencias = dependenciasPorDefecto) {
  const app = new Hono<Contexto>().basePath('/api/v1');

  // RNF-006: la API solo devuelve JSON; nada se ejecuta ni se incrusta desde sus respuestas.
  app.use(
    '*',
    secureHeaders({
      contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
      strictTransportSecurity: 'max-age=31536000',
      referrerPolicy: 'strict-origin-when-cross-origin',
      xFrameOptions: 'DENY',
    }),
  );

  app.get('/health', (c) => {
    const entorno = (c.env?.APP_ENV ?? 'local') as Salud['entorno'];
    return c.json(
      SaludSchema.parse({
        status: 'ok',
        servicio: 'unsch-fedup-api',
        entorno,
        instante: deps.ahora().toISOString(),
      }),
    );
  });

  /**
   * PROVISIONAL (spec programación §6): sirve las instantáneas de R2 mientras no se autorice el dominio propio del
   * bucket (verificación 2, doc 30). Sí invoca el Worker por visita; por eso solo expone archivos de instantánea
   * y responde con caché agresiva en el borde.
   */
  app.get('/publico/:edicion/:archivo', async (c) => {
    const { edicion, archivo } = c.req.param();
    if (!/^[a-z0-9-]+$/.test(edicion) || !/^(manifest|datos\.v\d+)\.json$/.test(archivo)) {
      return c.json({ error: 'no_encontrado' }, 404);
    }
    const almacen = deps.almacen(c.env);
    const objeto = almacen ? await almacen.leer(`${edicion}/${archivo}`) : null;
    if (!objeto) return c.json({ error: 'no_publicado' }, 404);
    return new Response(objeto.cuerpo, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control':
          archivo === 'manifest.json'
            ? 'public, max-age=15'
            : 'public, max-age=31536000, immutable',
        ETag: objeto.etag,
        'Access-Control-Allow-Origin': '*',
      },
    });
  });

  app.route('/admin', rutasAdmin(deps));

  app.notFound((c) => c.json({ error: 'no_encontrado' }, 404));
  app.onError((err, c) => {
    if (err instanceof ErrorConflicto) {
      return c.json({ error: 'conflicto', mensaje: 'Ya existe un registro con esos datos.' }, 409);
    }
    console.error('error_no_controlado', { mensaje: err.message });
    return c.json({ error: 'error_interno' }, 500);
  });

  return app;
}
