import type { MedidaCuota } from '@unsch/contracts';

/** Límites diarios del plan Free (doc 35 §1; verificados en la documentación de Cloudflare). */
export const LIMITES_FREE = {
  workersSolicitudes: 100_000,
  d1FilasLeidas: 5_000_000,
  d1FilasEscritas: 100_000,
} as const;

/** Umbrales operativos del encargo (§44): 50 %, 75 % y 90 %. */
export function medir(uso: number, limite: number): MedidaCuota {
  const exacto = (uso / limite) * 100;
  // El nivel usa el valor exacto; el porcentaje se redondea solo para mostrarlo.
  const nivel =
    exacto >= 90 ? 'CRITICO' : exacto >= 75 ? 'ALERTA' : exacto >= 50 ? 'AVISO' : 'NORMAL';
  const porcentaje = Math.round(exacto * 10) / 10;
  return { uso, limite, porcentaje, nivel };
}

/** Rango UTC [desde, hasta) del día civil de Lima (UTC−5, sin horario de verano). */
export function rangoDiaLima(hoyLima: string): { desde: string; hasta: string } {
  const desde = `${hoyLima}T05:00:00.000Z`;
  return { desde, hasta: new Date(Date.parse(desde) + 86_400_000).toISOString() };
}
