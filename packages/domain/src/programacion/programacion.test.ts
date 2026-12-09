import { describe, expect, it } from 'vitest';
import { ALGORITMO_SORTEO, ejecutarSorteo, ErrorSorteo } from './sorteo';
import { generarFixture } from './fixture';
import { detectarConflictos, type EncuentroAgendado } from './conflictos';
import { limaAUtc, utcAFechaLima } from './hora';

const escuelas = Array.from({ length: 10 }, (_, i) => `esc-${String(i + 1).padStart(2, '0')}`);

describe('Sorteo reproducible (RN-033)', () => {
  it('la misma semilla produce el mismo resultado, sin importar el orden de entrada', () => {
    const a = ejecutarSorteo(escuelas, 2, 'acta-001');
    const b = ejecutarSorteo([...escuelas].reverse(), 2, 'acta-001');
    expect(a).toEqual(b);
    expect(a.algoritmo).toBe(ALGORITMO_SORTEO);
  });

  it('otra semilla produce otro reparto', () => {
    expect(ejecutarSorteo(escuelas, 2, 'acta-001').grupos).not.toEqual(
      ejecutarSorteo(escuelas, 2, 'acta-002').grupos,
    );
  });

  it('reparte equilibrado y sin perder ni repetir participantes', () => {
    const { grupos } = ejecutarSorteo(escuelas, 3, 's');
    expect(grupos.map((g) => g.length).sort()).toEqual([3, 3, 4]);
    expect(grupos.flat().sort()).toEqual(escuelas);
  });

  it('rechaza grupos de menos de 2 y participantes duplicados', () => {
    expect(() => ejecutarSorteo(escuelas.slice(0, 3), 2, 's')).toThrow(ErrorSorteo);
    expect(() => ejecutarSorteo(['a', 'a', 'b', 'c'], 1, 's')).toThrow(ErrorSorteo);
    expect(() => ejecutarSorteo(escuelas, 0, 's')).toThrow(ErrorSorteo);
  });
});

describe('Fixture todos contra todos (CA2)', () => {
  it.each([2, 3, 4, 5, 6])('con %i equipos cada pareja juega exactamente una vez', (n) => {
    const eq = escuelas.slice(0, n);
    const partidos = generarFixture(eq);
    expect(partidos).toHaveLength((n * (n - 1)) / 2);
    const parejas = new Set(partidos.map((p) => [p.local, p.visitante].sort().join('|')));
    expect(parejas.size).toBe(partidos.length);
    // Nadie juega dos veces en la misma ronda.
    for (const r of new Set(partidos.map((p) => p.ronda))) {
      const enRonda = partidos.filter((p) => p.ronda === r).flatMap((p) => [p.local, p.visitante]);
      expect(new Set(enRonda).size).toBe(enRonda.length);
    }
  });
});

describe('Conflictos de programación (RN-011)', () => {
  const h = (hh: number, mm = 0) => Date.UTC(2027, 4, 10, hh, mm);
  const existentes: EncuentroAgendado[] = [
    { id: 'e1', sedeId: 'sede-a', inicio: h(15), fin: h(16), participantes: ['is', 'de'] },
  ];

  it('detecta choque de sede', () => {
    const c = detectarConflictos(
      existentes,
      {
        id: 'e2',
        sedeId: 'sede-a',
        inicio: h(15, 30),
        fin: h(16, 30),
        participantes: ['ec', 'ic'],
      },
      60,
    );
    expect(c).toEqual([{ tipo: 'SEDE', encuentroId: 'e1' }]);
  });

  it('detecta choque de escuela y falta de descanso', () => {
    const choque = detectarConflictos(
      existentes,
      {
        id: 'e2',
        sedeId: 'sede-b',
        inicio: h(15, 30),
        fin: h(16, 30),
        participantes: ['is', 'ic'],
      },
      60,
    );
    expect(choque).toEqual([{ tipo: 'PARTICIPANTE', encuentroId: 'e1', participante: 'is' }]);
    const descanso = detectarConflictos(
      existentes,
      {
        id: 'e2',
        sedeId: 'sede-b',
        inicio: h(16, 30),
        fin: h(17, 30),
        participantes: ['de', 'ic'],
      },
      60,
    );
    expect(descanso).toEqual([{ tipo: 'DESCANSO', encuentroId: 'e1', participante: 'de' }]);
  });

  it('acepta un horario sin choques y se ignora a sí mismo al reprogramar', () => {
    expect(
      detectarConflictos(
        existentes,
        { id: 'e2', sedeId: 'sede-b', inicio: h(17), fin: h(18), participantes: ['de', 'ic'] },
        60,
      ),
    ).toEqual([]);
    expect(
      detectarConflictos(
        existentes,
        {
          id: 'e1',
          sedeId: 'sede-a',
          inicio: h(15, 30),
          fin: h(16, 30),
          participantes: ['is', 'de'],
        },
        60,
      ),
    ).toEqual([]);
  });
});

describe('Hora de Lima (RN-036)', () => {
  it('convierte la hora local de Lima (UTC−5) a UTC y de vuelta', () => {
    expect(limaAUtc('2027-05-10T15:00')).toBe('2027-05-10T20:00:00.000Z');
    expect(limaAUtc('2027-05-10T21:30')).toBe('2027-05-11T02:30:00.000Z');
    expect(utcAFechaLima('2027-05-11T02:30:00.000Z')).toBe('2027-05-10');
  });

  it('rechaza formatos inválidos', () => {
    expect(() => limaAUtc('10/05/2027 15:00')).toThrow();
    expect(() => limaAUtc('2027-13-10T15:00')).toThrow();
  });
});
