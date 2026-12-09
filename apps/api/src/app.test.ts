import { describe, expect, it } from 'vitest';
import { SaludSchema } from '@unsch/contracts';
import { crearApp } from './app';

const fijo = new Date('2027-01-01T15:00:00.000Z');
const app = crearApp({ ahora: () => fijo });
const env = { APP_ENV: 'local' } as unknown as Env;

describe('API v1', () => {
  it('GET /api/v1/health cumple el contrato', async () => {
    const res = await app.request('/api/v1/health', {}, env);
    expect(res.status).toBe(200);
    const cuerpo = SaludSchema.parse(await res.json());
    expect(cuerpo.instante).toBe('2027-01-01T15:00:00.000Z');
  });

  it('las rutas admin responden 401 sin identidad', async () => {
    for (const metodo of ['GET', 'POST', 'DELETE']) {
      const res = await app.request('/api/v1/admin/results', { method: metodo }, env);
      expect(res.status, metodo).toBe(401);
    }
  });

  it('rutas desconocidas devuelven 404 JSON', async () => {
    const res = await app.request('/api/v1/nada', {}, env);
    expect(res.status).toBe(404);
  });
});
