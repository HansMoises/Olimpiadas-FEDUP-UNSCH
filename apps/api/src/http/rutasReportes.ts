import { Hono } from 'hono';
import { EmisionSchema, EmitirReporteSchema } from '@unsch/contracts';
import { fechaLima } from '../aplicacion/utilidades';
import { crearEscritura, leerCuerpo } from './escritura';
import { exigir, idempotente } from './middlewares';
import type { Contexto, Dependencias } from './tipos';

/** Los reportes se generan en el navegador (ADR-006); aquí solo se registra y audita cada emisión. */
export function rutasReportes(deps: Dependencias) {
  const app = new Hono<Contexto>();

  app.post('/reportes/emisiones', exigir('reporte.generar'), idempotente(deps), async (c) => {
    const datos = await leerCuerpo(c, EmitirReporteSchema);
    if (!datos) return c.json({ error: 'datos_invalidos' }, 400);
    const ahora = deps.ahora();
    const id = deps.generarId();
    const codigo = `REP-${fechaLima(ahora).replaceAll('-', '')}-${id.replaceAll('-', '').slice(0, 6)}`;
    const cuerpo = EmisionSchema.parse({
      codigo,
      emisor: c.var.usuario.correo,
      emitidoEn: ahora.toISOString(),
    });
    await c.var.repos.auditoria.registrar(
      crearEscritura(
        deps,
        c,
        {
          accion: 'REPORTE_EMITIDO',
          entidad: 'reporte',
          entidadId: codigo,
          antes: null,
          despues: { ...datos, codigo },
          motivo: null,
        },
        201,
        cuerpo,
      ),
    );
    return c.json(cuerpo, 201);
  });

  return app;
}
