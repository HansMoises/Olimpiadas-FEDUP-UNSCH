import { describe, expect, it } from 'vitest';
import { PERMISOS, ROLES, puede, type Asignacion } from './permisos';

const global = (rol: Asignacion['rol']): Asignacion => ({ rol, alcance: { tipo: 'GLOBAL' } });

describe('RBAC con alcance (RF-032, RN-021)', () => {
  it('ADMIN tiene todos los permisos', () => {
    for (const p of PERMISOS) expect(puede([global('ADMIN')], p), p).toBe(true);
  });

  it('solo ADMIN ve la auditoría y gestiona usuarios', () => {
    for (const rol of ROLES.filter((r) => r !== 'ADMIN')) {
      expect(puede([global(rol)], 'auditoria.ver'), rol).toBe(false);
      expect(puede([global(rol)], 'usuario.gestionar'), rol).toBe(false);
    }
  });

  it('un coordinador de futsal no actúa sobre natación', () => {
    const coord: Asignacion[] = [
      { rol: 'COORDINADOR', alcance: { tipo: 'DISCIPLINA', disciplinaId: 'futsal' } },
    ];
    expect(puede(coord, 'resultado.registrar', { disciplinaId: 'futsal' })).toBe(true);
    expect(puede(coord, 'resultado.registrar', { disciplinaId: 'natacion' })).toBe(false);
  });

  it('un delegado solo inscribe en su escuela', () => {
    const delegado: Asignacion[] = [
      { rol: 'DELEGADO', alcance: { tipo: 'ESCUELA', escuelaId: 'is' } },
    ];
    expect(puede(delegado, 'inscripcion.gestionar', { escuelaId: 'is' })).toBe(true);
    expect(puede(delegado, 'inscripcion.gestionar', { escuelaId: 'de' })).toBe(false);
    expect(puede(delegado, 'resultado.validar', { escuelaId: 'is' })).toBe(false);
  });

  it('un alcance acotado no cubre recursos sin ese atributo', () => {
    const coord: Asignacion[] = [
      { rol: 'COORDINADOR', alcance: { tipo: 'DISCIPLINA', disciplinaId: 'futsal' } },
    ];
    expect(puede(coord, 'resultado.registrar', { escuelaId: 'is' })).toBe(false);
  });

  it('las asignaciones revocadas no cuentan', () => {
    expect(puede([{ ...global('ADMIN'), revocada: true }], 'panel.ver')).toBe(false);
  });

  it('sin asignaciones no hay permisos', () => {
    expect(puede([], 'panel.ver')).toBe(false);
  });

  it('registrador y validador tienen permisos separados (RN-032)', () => {
    expect(puede([global('REGISTRADOR')], 'resultado.validar')).toBe(false);
    expect(puede([global('VALIDADOR')], 'resultado.registrar')).toBe(false);
  });
});
