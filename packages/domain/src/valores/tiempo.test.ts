import { describe, expect, it } from 'vitest';
import { formatearTiempo, parsearTiempo, tiempoCentesimas } from './tiempo';

describe('TiempoCentesimas (RN-027)', () => {
  it('formatea menos de un minuto como ss.cc', () => {
    expect(formatearTiempo(tiempoCentesimas(5788))).toBe('57.88');
    expect(formatearTiempo(tiempoCentesimas(1084))).toBe('10.84');
    expect(formatearTiempo(tiempoCentesimas(5))).toBe('0.05');
  });

  it('formatea un minuto o más como m:ss.cc', () => {
    expect(formatearTiempo(tiempoCentesimas(6245))).toBe('1:02.45');
    expect(formatearTiempo(tiempoCentesimas(6000))).toBe('1:00.00');
  });

  it('formatea una hora o más como h:mm:ss.cc', () => {
    expect(formatearTiempo(tiempoCentesimas(360_000 + 6245))).toBe('1:01:02.45');
  });

  it('rechaza negativos y no enteros', () => {
    expect(() => tiempoCentesimas(-1)).toThrow();
    expect(() => tiempoCentesimas(12.5)).toThrow();
    expect(() => tiempoCentesimas(Number.NaN)).toThrow();
  });

  it('parsea y es inverso del formateo', () => {
    for (const texto of ['57.88', '1:02.45', '0.05', '1:01:02.45', '10:00.00']) {
      expect(formatearTiempo(parsearTiempo(texto))).toBe(texto);
    }
  });

  it('rechaza textos mal formados', () => {
    for (const texto of ['', '57.8', '1:2.45', '1:60.00', 'abc', '-1.00', '57,88']) {
      expect(() => parsearTiempo(texto), texto).toThrow();
    }
  });
});
