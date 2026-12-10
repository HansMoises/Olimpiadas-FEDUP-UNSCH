/**
 * Respaldo diario de D1 en un bucket R2 PRIVADO (Sprint 14, R-08). Guarda todas las tablas (excepto las
 * internas y d1_migrations) como JSON, con la última migración aplicada para restaurar sobre ese esquema
 * (doc 36: migraciones + datos). Conserva 30 días. Contiene datos personales: el bucket nunca es público.
 */
export const FORMATO_RESPALDO = 'unsch-fedup-respaldo-v1';
export const PUNTERO = 'd1/ultimo.json';
const RETENCION_DIAS = 30;

export interface InfoRespaldo {
  clave: string;
  creadoEn: string;
  migracion: string | null;
  tablas: number;
  filas: number;
  bytes: number;
}

export async function respaldarD1(
  db: D1Database,
  bucket: R2Bucket,
  ahora: Date,
): Promise<InfoRespaldo> {
  const { results: tablas } = await db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name <> 'd1_migrations' ORDER BY name",
    )
    .all<{ name: string }>();
  const nombres = tablas.map((t) => t.name);
  // Una sola ida y vuelta a D1 para todas las tablas.
  const lecturas = await db.batch(
    nombres.map((n) => db.prepare(`SELECT * FROM "${n.replaceAll('"', '""')}"`)),
  );
  const migracion = await db
    .prepare('SELECT name FROM d1_migrations ORDER BY id DESC LIMIT 1')
    .first<{ name: string }>()
    .catch(() => null);
  const datos: Record<string, unknown[]> = {};
  const conteos: Record<string, number> = {};
  nombres.forEach((n, i) => {
    const filas = (lecturas[i]?.results ?? []) as unknown[];
    datos[n] = filas;
    conteos[n] = filas.length;
  });
  const creadoEn = ahora.toISOString();
  const cuerpo = JSON.stringify({
    formato: FORMATO_RESPALDO,
    creadoEn,
    migracion: migracion?.name ?? null,
    conteos,
    tablas: datos,
  });
  const clave = `d1/${creadoEn.replace(/[:.]/g, '-')}.json`;
  await bucket.put(clave, cuerpo, {
    httpMetadata: { contentType: 'application/json; charset=utf-8' },
  });
  const info: InfoRespaldo = {
    clave,
    creadoEn,
    migracion: migracion?.name ?? null,
    tablas: nombres.length,
    filas: Object.values(conteos).reduce((a, b) => a + b, 0),
    bytes: cuerpo.length,
  };
  await bucket.put(PUNTERO, JSON.stringify(info), {
    httpMetadata: { contentType: 'application/json; charset=utf-8' },
  });
  await podar(bucket, ahora);
  return info;
}

/** Borra los respaldos con más de 30 días (la fecha va en la clave). */
async function podar(bucket: R2Bucket, ahora: Date) {
  const limite = ahora.getTime() - RETENCION_DIAS * 86_400_000;
  const viejas: string[] = [];
  let cursor: string | undefined;
  do {
    const r = await bucket.list({ prefix: 'd1/', ...(cursor ? { cursor } : {}) });
    for (const o of r.objects)
      if (o.key !== PUNTERO && o.uploaded.getTime() < limite) viejas.push(o.key);
    cursor = r.truncated ? r.cursor : undefined;
  } while (cursor);
  if (viejas.length) await bucket.delete(viejas);
}

export async function ultimoRespaldo(bucket: R2Bucket): Promise<InfoRespaldo | null> {
  const o = await bucket.get(PUNTERO);
  return o ? ((await o.json()) as InfoRespaldo) : null;
}

/** Deja constancia en la auditoría inmutable (sin datos personales). */
export async function auditarRespaldo(
  db: D1Database,
  info: InfoRespaldo,
  usuarioId: string,
  ahora: Date,
) {
  await db
    .prepare(
      'INSERT INTO auditoria (instante, usuario_id, accion, entidad, entidad_id, despues, motivo) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
    .bind(
      ahora.toISOString(),
      usuarioId,
      'RESPALDO_CREADO',
      'respaldo',
      info.clave,
      JSON.stringify({
        tablas: info.tablas,
        filas: info.filas,
        bytes: info.bytes,
        migracion: info.migracion,
      }),
      usuarioId === 'sistema-respaldo'
        ? 'Respaldo diario automático'
        : 'Respaldo solicitado desde el panel',
    )
    .run();
}
