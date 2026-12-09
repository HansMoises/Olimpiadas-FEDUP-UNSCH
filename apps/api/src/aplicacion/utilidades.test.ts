import { describe, expect, it } from 'vitest';
import { fechaLima, truncarIp } from './utilidades';

describe('utilidades', () => {
  it('trunca IPv4 a /24 e IPv6 a /48', () => {
    expect(truncarIp('190.42.13.77')).toBe('190.42.13.0');
    expect(truncarIp('2800:200:e840:1234::1')).toBe('2800:200:e840::');
    expect(truncarIp(null)).toBeNull();
  });

  it('calcula la fecha civil en America/Lima (UTC-5)', () => {
    expect(fechaLima(new Date('2027-01-02T03:00:00Z'))).toBe('2027-01-01');
    expect(fechaLima(new Date('2027-01-02T06:00:00Z'))).toBe('2027-01-02');
  });
});
