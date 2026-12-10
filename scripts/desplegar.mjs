// Despliegue por entorno (Sprint 13). Uso: node scripts/desplegar.mjs <staging|production>
// 1) Compila la web con VITE_ENTORNO (en producción, la portada excluye los datos demostrativos, RN-026).
// 2) En producción, se niega a desplegar si la D1 tiene filas con es_demo = 1.
// 3) Aplica las migraciones pendientes y despliega el Worker con sus Static Assets.
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const entorno = process.argv[2];
if (!['staging', 'production'].includes(entorno)) {
  console.error('Uso: node scripts/desplegar.mjs <staging|production>');
  process.exit(1);
}
const raiz = resolve(import.meta.dirname, '..');
const api = resolve(raiz, 'apps/api');
const wrangler = resolve(raiz, 'node_modules/wrangler/bin/wrangler.js');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const w = (args, capturar = false) =>
  execFileSync(process.execPath, [wrangler, ...args], {
    cwd: api,
    env: { ...process.env, CI: '1' },
    encoding: 'utf-8',
    stdio: capturar ? 'pipe' : 'inherit',
  });

console.log(`▶ Compilando la web para ${entorno}`);
execFileSync(npm, ['run', 'build', '-w', '@unsch/web'], {
  cwd: raiz,
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: {
    ...process.env,
    VITE_ENTORNO: entorno,
    // Producción lee las instantáneas desde el dominio propio de R2 (ADR-002); staging, por el Worker.
    ...(entorno === 'production'
      ? { VITE_PUBLICO_BASE: 'https://datos-juegos.mesa-maestra.site' }
      : {}),
  },
});

console.log('▶ Migraciones pendientes');
w(['d1', 'migrations', 'apply', 'DB', '--remote', '--env', entorno]);

if (entorno === 'production') {
  console.log('▶ Verificando que no haya datos demostrativos (RN-026)');
  const tablas = ['edicion', 'escuela', 'disciplina', 'sede', 'participante'];
  const sql = tablas
    .map((t) => `SELECT '${t}' AS t, COUNT(*) AS n FROM ${t} WHERE es_demo = 1`)
    .join(' UNION ALL ');
  const salida = w(
    ['d1', 'execute', 'DB', '--remote', '--env', entorno, '--json', '--command', sql],
    true,
  );
  const filas = JSON.parse(salida.slice(salida.indexOf('[')))[0].results.filter((f) => f.n > 0);
  if (filas.length) {
    console.error('✖ Hay datos demostrativos en producción:', filas);
    process.exit(1);
  }
}

console.log(`▶ Desplegando ${entorno}`);
w(['deploy', '--env', entorno]);
console.log('✔ Listo');
