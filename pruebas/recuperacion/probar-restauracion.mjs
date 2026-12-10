// Respaldo y restauración de D1 (Sprint 12, R-08). Uso: node pruebas/recuperacion/probar-restauracion.mjs [entorno]
// Procedimiento verificado: el ESQUEMA sale de las migraciones del repositorio y el respaldo guarda SOLO DATOS.
// (El export completo de D1 crea las tablas en orden alfabético y no se puede restaurar tal cual: asignacion_rol
// se crea antes que usuario y la clave foránea falla.)
// 1) Exporta los datos de la D1 remota (sin d1_migrations) a backups/ (ignorado por git: contiene datos personales).
// 2) Crea una D1 local aislada (.wrangler/restauracion), aplica las migraciones e importa los datos.
// 3) Compara el número de filas de cada tabla entre el origen y la copia restaurada.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const entorno = process.argv[2] ?? 'staging';
const raiz = resolve(import.meta.dirname, '../..');
const api = resolve(raiz, 'apps/api');
const wrangler = resolve(raiz, 'node_modules/wrangler/bin/wrangler.js');
const aislado = resolve(raiz, '.wrangler/restauracion');
const sello = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const archivo = resolve(raiz, 'backups', `d1-${entorno}-${sello}.sql`);

const w = (args) =>
  execFileSync(process.execPath, [wrangler, ...args], {
    cwd: api,
    env: { ...process.env, CI: '1' },
    encoding: 'utf-8',
    maxBuffer: 64 * 1024 * 1024,
  });
const consulta = (sql, remoto) => {
  const salida = w([
    'd1',
    'execute',
    'DB',
    ...(remoto ? ['--remote', '--env', entorno] : ['--local', '--persist-to', aislado]),
    '--json',
    '--command',
    sql,
  ]);
  return JSON.parse(salida.slice(salida.indexOf('[')))[0].results;
};

mkdirSync(resolve(raiz, 'backups'), { recursive: true });
const tablas = consulta(
  "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name <> 'd1_migrations' ORDER BY name",
  true,
).map((t) => t.name);
console.log(`1) Exportando datos de D1 (${entorno}, ${tablas.length} tablas) → ${archivo}`);
w([
  'd1',
  'export',
  'DB',
  '--remote',
  '--env',
  entorno,
  '--no-schema',
  ...tablas.flatMap((t) => ['--table', t]),
  '--output',
  archivo,
]);
console.log(`   ${(statSync(archivo).size / 1024).toFixed(1)} KB`);

console.log('2) Restaurando en una D1 local aislada: migraciones + datos');
rmSync(aislado, { recursive: true, force: true });
w(['d1', 'migrations', 'apply', 'DB', '--local', '--persist-to', aislado]);
w(['d1', 'execute', 'DB', '--local', '--persist-to', aislado, '--file', archivo]);

console.log('3) Comparando filas por tabla');
// D1 limita los términos de un SELECT compuesto: se cuentan las tablas en grupos de 5.
const contar = (remoto) => {
  const r = {};
  for (let i = 0; i < tablas.length; i += 5) {
    const sql = tablas
      .slice(i, i + 5)
      .map((n) => `SELECT '${n}' AS t, COUNT(*) AS n FROM "${n}"`)
      .join(' UNION ALL ');
    for (const f of consulta(sql, remoto)) r[f.t] = f.n;
  }
  return r;
};
const origen = contar(true);
const copia = contar(false);
let ok = true;
for (const t of tablas) {
  const igual = origen[t] === copia[t];
  ok &&= igual;
  console.log(
    `   ${igual ? 'ok ' : 'DIF'} ${t.padEnd(24)} origen ${String(origen[t]).padStart(5)}  copia ${String(copia[t]).padStart(5)}`,
  );
}
console.log(
  ok
    ? `RESTAURACIÓN VERIFICADA: ${tablas.length} tablas idénticas.`
    : 'DIFERENCIAS EN LA RESTAURACIÓN',
);
process.exit(ok ? 0 : 1);
