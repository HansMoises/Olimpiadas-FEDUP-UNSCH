import { describe, expect, it } from 'vitest';
import {
  ErrorInscripcion,
  etiquetaPublica,
  normalizarCodigo,
  normalizarNombre,
  ramaCompatible,
} from './inscripcion';

describe('Inscripciones (dominio)', () => {
  it('normaliza el código de matrícula y rechaza formatos absurdos', () => {
    expect(normalizarCodigo(' 2719 0123a ')).toBe('27190123A');
    expect(() => normalizarCodigo('12')).toThrow(ErrorInscripcion);
    expect(() => normalizarCodigo('27190123;DROP')).toThrow(ErrorInscripcion);
  });
  it('normaliza nombres', () => {
    expect(normalizarNombre('  María   del  Pilar ')).toBe('María del Pilar');
    expect(() => normalizarNombre('A')).toThrow(ErrorInscripcion);
  });
  it('elegibilidad por rama (CA4)', () => {
    expect(ramaCompatible('MUJERES', 'MUJERES')).toBe(true);
    expect(ramaCompatible('VARONES', 'MUJERES')).toBe(false);
    expect(ramaCompatible('VARONES', 'MIXTO')).toBe(true);
    expect(ramaCompatible('MUJERES', 'POR_DEFINIR')).toBe(true);
  });
  it('etiqueta pública según consentimiento (CA5)', () => {
    const d = { nombres: 'Ana', apellidos: 'Quispe', consientePublicar: true, anonimizado: false };
    expect(etiquetaPublica(d, 'Enfermería', 'x')).toBe('Ana Quispe');
    expect(etiquetaPublica({ ...d, consientePublicar: false }, 'Enfermería', 'x')).toBe(
      'Deportista de Enfermería',
    );
    expect(etiquetaPublica({ ...d, anonimizado: true }, 'Enfermería', 'x')).toBe(
      'Deportista de Enfermería',
    );
    expect(etiquetaPublica(null, 'Enfermería', 'Deportista demostrativo 1')).toBe(
      'Deportista demostrativo 1',
    );
  });
});
