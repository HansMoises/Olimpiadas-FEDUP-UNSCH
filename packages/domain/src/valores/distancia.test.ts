import { describe, expect, it } from 'vitest';
import { distanciaMilimetros, formatearDistancia, parsearDistancia } from './distancia';

describe('DistanciaMilimetros (RN-027)', () => {
  it('formatea en metros con dos decimales', () => {
    expect(formatearDistancia(distanciaMilimetros(5420))).toBe('5.42 m');
    expect(formatearDistancia(distanciaMilimetros(5405))).toBe('5.40 m');
    expect(formatearDistancia(distanciaMilimetros(12_000))).toBe('12.00 m');
  });

  it('parsea metros sin perder precisión de punto flotante', () => {
    expect(parsearDistancia('5.42')).toBe(5420);
    expect(parsearDistancia('0.29')).toBe(290);
    expect(parsearDistancia('12')).toBe(12_000);
  });

  it('rechaza valores inválidos', () => {
    expect(() => distanciaMilimetros(-1)).toThrow();
    expect(() => distanciaMilimetros(1.5)).toThrow();
    expect(() => parsearDistancia('5.425')).toThrow();
    expect(() => parsearDistancia('x')).toThrow();
  });
});
