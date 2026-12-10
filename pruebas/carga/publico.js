/* global __ENV */
// Prueba de carga de BAJA ESCALA sobre la lectura pública (Sprint 12, RNF-003). Ejecutar SOLO contra staging:
//   k6 run -e BASE=https://unsch-fedup-api-staging.hans-garcia-27.workers.dev pruebas/carga/publico.js
// Presupuesto: 600 iteraciones ≈ 600 HTML (Static Assets, no cuentan) + 600 manifiestos + ≤600 datos por el
// Worker provisional ≈ 1 200 invocaciones (1,2 % de las 100 000 diarias que la cuenta comparte con otros proyectos).
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE;
if (!BASE || !BASE.startsWith('https://unsch-fedup-api-staging.')) {
  throw new Error('Define BASE con la URL de staging (nunca producción ni otros proyectos).');
}

export const options = {
  scenarios: {
    lectura_publica: { executor: 'shared-iterations', vus: 10, iterations: 600, maxDuration: '5m' },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{tipo:estatico}': ['p(95)<800'],
    'http_req_duration{tipo:manifiesto}': ['p(95)<800'],
    'http_req_duration{tipo:datos}': ['p(95)<1500'],
  },
};

export default function () {
  const html = http.get(`${BASE}/`, { tags: { tipo: 'estatico' } });
  check(html, { 'portada 200': (r) => r.status === 200 });

  const m = http.get(`${BASE}/api/v1/publico/ed-2027/manifest.json`, {
    tags: { tipo: 'manifiesto' },
  });
  check(m, { 'manifiesto 200': (r) => r.status === 200 });
  if (m.status === 200) {
    const archivo = m.json('archivo');
    const d = http.get(`${BASE}/api/v1/publico/ed-2027/${archivo}`, { tags: { tipo: 'datos' } });
    check(d, { 'datos 200': (r) => r.status === 200 });
  }
  sleep(1);
}
