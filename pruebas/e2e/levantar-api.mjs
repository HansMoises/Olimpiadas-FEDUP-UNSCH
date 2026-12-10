// Entorno E2E aislado (Sprint 12): recrea una D1/R2 local propia en .wrangler/e2e, aplica migraciones y
// semillas (catálogo, reglas propuestas y demo) y levanta la API en el puerto 8788. Nunca toca staging
// ni los datos de desarrollo (.wrangler/state).
import { execFileSync, spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';

const raiz = resolve(import.meta.dirname, '../..');
const api = resolve(raiz, 'apps/api');
const persistir = resolve(raiz, '.wrangler/e2e');
const wrangler = resolve(raiz, 'node_modules/wrangler/bin/wrangler.js');
const correr = (...args) =>
  execFileSync(process.execPath, [wrangler, ...args, '--persist-to', persistir], {
    cwd: api,
    stdio: 'inherit',
    env: { ...process.env, CI: '1' },
  });

rmSync(persistir, { recursive: true, force: true });
correr('d1', 'migrations', 'apply', 'DB', '--local');
for (const semilla of ['catalogo-2027.sql', 'reglas-propuestas-2027.sql', 'demo.sql']) {
  correr('d1', 'execute', 'DB', '--local', '--file', `../../packages/database/seeds/${semilla}`);
}
const hijo = spawn(
  process.execPath,
  [wrangler, 'dev', '--port', '8788', '--ip', '127.0.0.1', '--persist-to', persistir],
  {
    cwd: api,
    stdio: 'inherit',
  },
);
const terminar = () => hijo.kill();
process.on('SIGINT', terminar);
process.on('SIGTERM', terminar);
process.on('exit', terminar);
