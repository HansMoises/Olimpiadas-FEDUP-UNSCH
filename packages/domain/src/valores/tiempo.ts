import { exigirEnteroNoNegativo } from './entero';

declare const marca: unique symbol;
/** Tiempo en centésimas de segundo (entero). */
export type TiempoCentesimas = number & { readonly [marca]: 'TiempoCentesimas' };

export function tiempoCentesimas(valor: number): TiempoCentesimas {
  return exigirEnteroNoNegativo(valor, 'El tiempo') as TiempoCentesimas;
}

const dos = (n: number) => n.toString().padStart(2, '0');

/** `ss.cc`, `m:ss.cc` o `h:mm:ss.cc` según la magnitud. */
export function formatearTiempo(t: TiempoCentesimas): string {
  const cent = t % 100;
  const totalSeg = Math.floor(t / 100);
  const seg = totalSeg % 60;
  const totalMin = Math.floor(totalSeg / 60);
  const min = totalMin % 60;
  const horas = Math.floor(totalMin / 60);
  if (horas > 0) return `${horas}:${dos(min)}:${dos(seg)}.${dos(cent)}`;
  if (totalMin > 0) return `${totalMin}:${dos(seg)}.${dos(cent)}`;
  return `${seg}.${dos(cent)}`;
}

const PATRON = /^(?:(?:(\d+):)?(\d{1,2}):)?(\d{1,2})\.(\d{2})$/;

/** Inverso de `formatearTiempo`. Exige dos decimales y segundos/minutos < 60 cuando hay unidad mayor. */
export function parsearTiempo(texto: string): TiempoCentesimas {
  const m = PATRON.exec(texto.trim());
  if (!m) throw new RangeError(`Tiempo con formato inválido: "${texto}"`);
  const [, h, mi, s, c] = m;
  const horas = h === undefined ? 0 : Number(h);
  const minutos = mi === undefined ? 0 : Number(mi);
  const segundos = Number(s);
  const tieneMinutos = mi !== undefined;
  if (tieneMinutos && (s!.length !== 2 || segundos >= 60)) {
    throw new RangeError(`Segundos inválidos en "${texto}"`);
  }
  if (h !== undefined && (mi!.length !== 2 || minutos >= 60)) {
    throw new RangeError(`Minutos inválidos en "${texto}"`);
  }
  return tiempoCentesimas(((horas * 60 + minutos) * 60 + segundos) * 100 + Number(c));
}
