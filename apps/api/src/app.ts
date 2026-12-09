import { Hono } from 'hono';
import { SaludSchema, type Salud } from '@unsch/contracts';

type Entorno = Salud['entorno'];

export interface Dependencias {
  /** Reloj inyectable (puerto `Reloj`, doc 16 §5) para pruebas deterministas. */
  ahora: () => Date;
}

export function crearApp(deps: Dependencias = { ahora: () => new Date() }) {
  const app = new Hono<{ Bindings: Env }>().basePath('/api/v1');

  app.get('/health', (c) => {
    const entorno = (c.env?.APP_ENV ?? 'local') as Entorno;
    const cuerpo = SaludSchema.parse({
      status: 'ok',
      servicio: 'unsch-sports-api',
      entorno,
      instante: deps.ahora().toISOString(),
    });
    return c.json(cuerpo);
  });

  // Rutas administrativas reservadas: Cloudflare Access (ADR-004) se integra en el Sprint 3.
  // Hasta entonces responden 401 para que nada quede expuesto por accidente.
  app.all('/admin/*', (c) =>
    c.json({ error: 'no_autenticado', mensaje: 'Se requiere identidad (Cloudflare Access).' }, 401),
  );

  app.notFound((c) => c.json({ error: 'no_encontrado' }, 404));
  app.onError((err, c) => {
    console.error('error_no_controlado', { mensaje: err.message });
    return c.json({ error: 'error_interno' }, 500);
  });

  return app;
}
