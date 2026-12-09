import { describe, expect, it } from 'vitest';
import {
  codigoEscuela,
  edicionEditable,
  transicionEdicionValida,
  nombrePruebaNormalizado,
} from './catalogo';

describe('Edición (RN-022)', () => {
  it('permite avanzar en orden y archivar solo lo cerrado', () => {
    expect(transicionEdicionValida('BORRADOR', 'ABIERTA')).toBe(true);
    expect(transicionEdicionValida('ABIERTA', 'EN_CURSO')).toBe(true);
    expect(transicionEdicionValida('EN_CURSO', 'CERRADA')).toBe(true);
    expect(transicionEdicionValida('CERRADA', 'ARCHIVADA')).toBe(true);
  });

  it('rechaza saltos y retrocesos', () => {
    expect(transicionEdicionValida('BORRADOR', 'EN_CURSO')).toBe(false);
    expect(transicionEdicionValida('CERRADA', 'EN_CURSO')).toBe(false);
    expect(transicionEdicionValida('ARCHIVADA', 'BORRADOR')).toBe(false);
  });

  it('una edición cerrada o archivada es de solo lectura', () => {
    expect(edicionEditable('EN_CURSO')).toBe(true);
    expect(edicionEditable('CERRADA')).toBe(false);
    expect(edicionEditable('ARCHIVADA')).toBe(false);
  });
});

describe('Código de escuela', () => {
  it('deriva un slug estable sin tildes', () => {
    expect(codigoEscuela('Administración de Empresas')).toBe('administracion-de-empresas');
    expect(codigoEscuela('Ciencias Físico-Matemáticas')).toBe('ciencias-fisico-matematicas');
    expect(codigoEscuela('  Ingeniería en Industrias Alimentarias ')).toBe(
      'ingenieria-en-industrias-alimentarias',
    );
  });
});

describe('Prueba', () => {
  it('normaliza el nombre para detectar duplicados', () => {
    expect(nombrePruebaNormalizado('  200 M  Pecho ')).toBe(nombrePruebaNormalizado('200 m pecho'));
  });
});
