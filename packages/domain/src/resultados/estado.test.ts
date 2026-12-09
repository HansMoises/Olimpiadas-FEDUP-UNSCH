import { describe, expect, it } from 'vitest';
import { aplicarTransicion, puedeTransicionar, type ContextoTransicion } from './estado';

const registrador = 'usr-registra';
const validador = 'usr-valida';
const ctx = (actor: string, extra: Partial<ContextoTransicion> = {}): ContextoTransicion => ({
  actorId: actor,
  registradoPor: registrador,
  ...extra,
});

describe('Máquina de estados del resultado (doc 16 §3.4, RF-030)', () => {
  it('recorre el flujo feliz Borrador → Pendiente → Validado → Publicado', () => {
    let e = aplicarTransicion('BORRADOR', 'ENVIAR', ctx(registrador));
    expect(e).toBe('PENDIENTE');
    e = aplicarTransicion(e, 'VALIDAR', ctx(validador));
    expect(e).toBe('VALIDADO');
    e = aplicarTransicion(e, 'PUBLICAR', ctx(validador));
    expect(e).toBe('PUBLICADO');
  });

  it('impide que quien registró valide su propio resultado (RN-032)', () => {
    expect(() => aplicarTransicion('PENDIENTE', 'VALIDAR', ctx(registrador))).toThrow(
      /Quien registra no puede validar/,
    );
  });

  it('exige motivo para rechazar, corregir y anular (RN-016)', () => {
    expect(() => aplicarTransicion('PENDIENTE', 'RECHAZAR', ctx(validador))).toThrow(/motivo/);
    expect(
      aplicarTransicion('PENDIENTE', 'RECHAZAR', ctx(validador, { motivo: 'Marcador mal' })),
    ).toBe('RECHAZADO');
    expect(() => aplicarTransicion('PUBLICADO', 'CORREGIR', ctx(validador))).toThrow(/motivo/);
    expect(
      aplicarTransicion('PUBLICADO', 'ANULAR', ctx(validador, { motivo: 'W.O. revocado' })),
    ).toBe('ANULADO');
  });

  it('un rechazado vuelve a borrador para corregirse', () => {
    expect(aplicarTransicion('RECHAZADO', 'REABRIR', ctx(registrador))).toBe('BORRADOR');
  });

  it('la corrección de un publicado lo marca CORREGIDO (la nueva versión va aparte)', () => {
    expect(
      aplicarTransicion('PUBLICADO', 'CORREGIR', ctx(validador, { motivo: 'Gol mal asignado' })),
    ).toBe('CORREGIDO');
  });

  it('rechaza transiciones inválidas', () => {
    expect(puedeTransicionar('BORRADOR', 'PUBLICAR')).toBe(false);
    expect(puedeTransicionar('ANULADO', 'REABRIR')).toBe(false);
    expect(() => aplicarTransicion('BORRADOR', 'VALIDAR', ctx(validador))).toThrow(/no permitida/);
  });
});
