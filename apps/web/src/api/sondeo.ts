import type { DatosPublicos } from '@unsch/contracts';

/** Intervalos de consulta del manifiesto (doc 30 §4). */
export const INTERVALO_VIVO_MS = 30_000;
export const INTERVALO_REPOSO_MS = 120_000;
export const ESPERA_MIN_MS = 30_000;
export const ESPERA_MAX_MS = 600_000;

const HORA = 3_600_000;

/** Hay actividad si algo está en curso o empieza/empezó cerca de ahora (−3 h … +2 h). */
export function hayActividad(d: DatosPublicos | null, ahora: number): boolean {
  if (!d) return false;
  const cerca = (iso: string | null) => {
    if (!iso) return false;
    const t = Date.parse(iso);
    return t >= ahora - 3 * HORA && t <= ahora + 2 * HORA;
  };
  return (
    d.encuentros.some(
      (e) =>
        e.estado === 'EN_CURSO' ||
        ((e.estado === 'PROGRAMADO' || e.estado === 'REPROGRAMADO') && cerca(e.inicio)),
    ) || d.individuales.some((p) => p.hojas.some((h) => cerca(h.inicio)))
  );
}

export const intervaloConsulta = (d: DatosPublicos | null, ahora: number) =>
  hayActividad(d, ahora) ? INTERVALO_VIVO_MS : INTERVALO_REPOSO_MS;

/** Espera exponencial con jitter (±20 %) tras `fallos` errores seguidos. */
export function esperaTrasError(fallos: number, azar: () => number = Math.random): number {
  const base = Math.min(ESPERA_MAX_MS, ESPERA_MIN_MS * 2 ** Math.max(0, fallos - 1));
  return Math.round(base * (0.8 + 0.4 * azar()));
}

/** «hace 12 s», «hace 3 min», «hace 2 h». */
export function haceCuanto(desde: Date, ahora: number): string {
  const s = Math.max(0, Math.round((ahora - desde.getTime()) / 1000));
  if (s < 60) return `hace ${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `hace ${m} min`;
  return `hace ${Math.round(m / 60)} h`;
}
