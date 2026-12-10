// Restauración de prueba desde el respaldo diario en R2 (Sprint 14). Uso:
//   node pruebas/recuperacion/restaurar-desde-r2.mjs <local|staging|production>
// 1) Lee el puntero d1/ultimo.json del bucket privado y descarga ese respaldo a backups/ (fuera del repositorio).
// 2) Lo convierte a SQL (solo datos) y lo carga en una D1 local aislada con las migraciones del repositorio.
// 3) Compara las filas de cada tabla con los conteos guardados en el propio respaldo.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const entorno = process.argv[2] ?? 'staging';
const bucket = {
  local: 'unsch-fedup-respaldos-local',
  staging: 'unsch-fedup-respaldos-staging',
  production: 'unsch-fedup-respaldos-prod',
}[entorno];
if (!bucket) throw new Error('Entorno: local, staging o production');
const raiz = resolve(import.meta.dirname, '../..');
const api = resolve(raiz, 'apps/api');
const wrangler = resolve(raiz, 'node_modules/wrangler/bin/wrangler.js');
const aislado = resolve(raiz, '.wrangler/restauracion-r2');
const destino = resolve(raiz, 'backups');
mkdirSync(destino, { recursive: true });
const w = (args) =>
  execFileSync(process.execPath, [wrangler, ...args], {
    cwd: api,
    env: { ...process.env, CI: '1' },
    encoding: 'utf-8',
    maxBuffer: 64 * 1024 * 1024,
  });
const ubicacion = entorno === 'local' ? ['--local'] : ['--remote'];
const bajar = (clave, archivo) =>
  w(['r2', 'object', 'get', `${bucket}/${clave}`, '--file', archivo, ...ubicacion]);

console.log(`1) Último respaldo de ${bucket}`);
const puntero = resolve(destino, `puntero-${entorno}.json`);
bajar('d1/ultimo.json', puntero);
const info = JSON.parse(readFileSync(puntero, 'utf-8'));
const archivo = resolve(destino, `r2-${entorno}-${info.clave.replace('d1/', '')}`);
bajar(info.clave, archivo);
const respaldo = JSON.parse(readFileSync(archivo, 'utf-8'));
if (respaldo.formato !== 'unsch-fedup-respaldo-v1')
  throw new Error(`Formato desconocido: ${respaldo.formato}`);
console.log(
  `   ${info.clave} · ${info.filas} filas en ${info.tablas} tablas · migración ${respaldo.migracion}`,
);

const valor = (v) =>
  v === null || v === undefined
    ? 'NULL'
    : typeof v === 'number'
      ? String(v)
      : typeof v === 'boolean'
        ? v
          ? '1'
          : '0'
        : `'${(typeof v === 'string' ? v : JSON.stringify(v)).replaceAll("'", "''")}'`;
const lineas = ['PRAGMA defer_foreign_keys = TRUE;'];
for (const [tabla, filas] of Object.entries(respaldo.tablas)) {
  for (const f of filas) {
    const cols = Object.keys(f);
    lineas.push(
      `INSERT INTO "${tabla}" (${cols.map((c) => `"${c}"`).join(', ')}) VALUES (${cols.map((c) => valor(f[c])).join(', ')});`,
    );
  }
}
const sql = `${archivo}.sql`;
writeFileSync(sql, lineas.join('\n'));

console.log('2) Restaurando en una D1 local aislada: migraciones + datos');
rmSync(aislado, { recursive: true, force: true });
w(['d1', 'migrations', 'apply', 'DB', '--local', '--persist-to', aislado]);
if (lineas.length > 1)
  w(['d1', 'execute', 'DB', '--local', '--persist-to', aislado, '--file', sql]);

console.log('3) Comparando con los conteos del respaldo');
const tablas = Object.keys(respaldo.conteos);
const copia = {};
for (let i = 0; i < tablas.length; i += 5) {
  const consulta = tablas
    .slice(i, i + 5)
    .map((n) => `SELECT '${n}' AS t, COUNT(*) AS n FROM "${n}"`)
    .join(' UNION ALL ');
  const salida = w([
    'd1',
    'execute',
    'DB',
    '--local',
    '--persist-to',
    aislado,
    '--json',
    '--command',
    consulta,
  ]);
  for (const f of JSON.parse(salida.slice(salida.indexOf('[')))[0].results) copia[f.t] = f.n;
}
let ok = true;
for (const t of tablas) {
  const igual = respaldo.conteos[t] === copia[t];
  ok &&= igual;
  if (!igual || respaldo.conteos[t] > 0)
    console.log(
      `   ${igual ? 'ok ' : 'DIF'} ${t.padEnd(24)} respaldo ${String(respaldo.conteos[t]).padStart(5)}  copia ${String(copia[t]).padStart(5)}`,
    );
}
console.log(
  ok
    ? `RESTAURACIÓN DESDE R2 VERIFICADA: ${tablas.length} tablas idénticas.`
    : 'DIFERENCIAS EN LA RESTAURACIÓN',
);
process.exit(ok ? 0 : 1);
