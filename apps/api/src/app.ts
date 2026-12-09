import { Hono } from 'hono';
import { SaludSchema, type Salud } from '@unsch/contracts';
import { reposD1 } from './adaptadores/d1';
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
};

export function crearApp(deps: Dependencias = dependenciasPorDefecto) {
  const app = new Hono<Contexto>().basePath('/api/v1');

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
