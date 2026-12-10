import { Hono } from 'hono';
import { OperacionSchema } from '@unsch/contracts';
import { LIMITES_FREE, medir, rangoDiaLima } from '../aplicacion/operacion';
import { fechaLima } from '../aplicacion/utilidades';
import { exigir } from './middlewares';
import { auditarRespaldo, respaldarD1, ultimoRespaldo } from '../adaptadores/respaldo';
import type { Contexto, Dependencias } from './tipos';

/** Panel operativo (RF-035): publicación, actividad del día y consumo de cuotas de la cuenta. */
const bucketDe = (c: { env: Env }) =>
  (c.env as unknown as { RESPALDOS?: R2Bucket }).RESPALDOS ?? null;
async function leerUltimo(c: { env: Env }) {
  const b = bucketDe(c);
  if (!b) return null;
  const u = await ultimoRespaldo(b).catch(() => null);
  return u
    ? { clave: u.clave, creadoEn: u.creadoEn, tablas: u.tablas, filas: u.filas, bytes: u.bytes }
    : null;
}

export function rutasOperacion(deps: Dependencias) {
  const app = new Hono<Contexto>();

  app.get('/operacion', exigir('panel.ver'), async (c) => {
    const ahora = deps.ahora();
    const hoy = fechaLima(ahora);
    const { desde, hasta } = rangoDiaLima(hoy);
    const op = await c.var.repos.panel.operacion(desde, hasta);

    let cuotas = null;
    let motivoSinCuotas: string | null = null;
    const cliente = deps.analiticas?.(c.env) ?? null;
    if (!cliente) {
      motivoSinCuotas = 'sin_token';
    } else {
      try {
        const u = await cliente.consumoDelDia(ahora);
        cuotas = {
          diaUtc: u.diaUtc,
          workersSolicitudes: medir(u.workers, LIMITES_FREE.workersSolicitudes),
          d1FilasLeidas: medir(u.d1Leidas, LIMITES_FREE.d1FilasLeidas),
          d1FilasEscritas: medir(u.d1Escritas, LIMITES_FREE.d1FilasEscritas),
        };
      } catch {
        motivoSinCuotas = 'analiticas_no_disponibles';
      }
    }

    return c.json(
      OperacionSchema.parse({
        publicacion: op.ultima
          ? {
              ...op.ultima,
              antiguedadMin: Math.max(
                0,
                Math.floor((ahora.getTime() - Date.parse(op.ultima.publicadoEn)) / 60_000),
              ),
            }
          : null,
        hoy: {
          fechaLima: hoy,
          pendientesValidacion: op.pendientesValidacion,
          eventosAuditoria: op.eventosAuditoria,
          reportesEmitidos: op.reportesEmitidos,
          publicaciones: op.publicaciones,
        },
        cuotas,
        motivoSinCuotas,
        respaldo: await leerUltimo(c),
      }),
    );
  });

  /** Respaldo inmediato (p. ej. antes de una operación delicada). Solo el administrador. */
  app.post('/respaldos', exigir('usuario.gestionar'), async (c) => {
    const bucket = bucketDe(c);
    if (!bucket)
      return c.json(
        { error: 'sin_bucket_respaldos', mensaje: 'Este entorno no tiene bucket de respaldos.' },
        503,
      );
    const ahora = deps.ahora();
    const info = await respaldarD1(c.env.DB, bucket, ahora);
    await auditarRespaldo(c.env.DB, info, c.var.usuario.id, ahora);
    return c.json(info, 201);
  });

  return app;
}
