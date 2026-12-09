import type { Context } from 'hono';
import { construirConVistaPrevia, construirManifiesto } from '../aplicacion/publicacion';
import { llavePublica } from '../aplicacion/llaves';
import { crearEscritura } from './escritura';
import type { Contexto, Dependencias } from './tipos';

export class ErrorPublicacion extends Error {
  constructor(
    readonly estado: 404 | 503,
    readonly codigo: string,
  ) {
    super(codigo);
  }
}

/** Reúne todo lo publicado de la edición y construye la instantánea (también la usa la vista previa del panel). */
export async function armarInstantanea(
  c: Context<Contexto>,
  edicionId: string,
  version: number,
  publicadoEn: string,
) {
  const r = c.var.repos;
  const base = await r.programacion.datosPublicos(edicionId);
  if (!base) return null;
  const [individuales, llaves, regla] = await Promise.all([
    r.individuales.publicados(edicionId),
    r.llaves.llavesDeEdicion(edicionId),
    r.clasificacion.reglaVigente(edicionId),
  ]);
  return construirConVistaPrevia(
    base,
    version,
    publicadoEn,
    individuales,
    llaves.map(llavePublica),
    regla,
  );
}

/**
 * CU-12: escribe primero `datos.vN.json` (inmutable) y al final `manifest.json`, y registra la publicación.
 * `sufijoClave` separa la idempotencia cuando la publicación la dispara otra acción (p. ej. validar).
 */
export async function publicarInstantanea(
  deps: Dependencias,
  c: Context<Contexto>,
  edicionId: string,
  motivo: string,
  sufijoClave = '',
) {
  const almacen = deps.almacen(c.env);
  if (!almacen) throw new ErrorPublicacion(503, 'almacen_no_configurado');
  const repo = c.var.repos.programacion;
  const version = ((await repo.ultimaPublicacion(edicionId))?.version ?? 0) + 1;
  const armado = await armarInstantanea(c, edicionId, version, deps.ahora().toISOString());
  if (!armado) throw new ErrorPublicacion(404, 'edicion_no_encontrada');
  const { datos } = armado;
  const archivo = `datos.v${version}.json`;
  const json = JSON.stringify(datos);
  await almacen.guardar(`${edicionId}/${archivo}`, json, 'public, max-age=31536000, immutable');
  await almacen.guardar(
    `${edicionId}/manifest.json`,
    JSON.stringify(construirManifiesto(edicionId, datos, archivo)),
    'public, max-age=15',
  );
  const cuerpo = {
    version,
    publicadoEn: datos.publicadoEn,
    archivo,
    encuentros: datos.encuentros.length,
  };
  const escritura = crearEscritura(
    deps,
    c,
    {
      accion: 'INSTANTANEA_PUBLICADA',
      entidad: 'publicacion',
      entidadId: `${edicionId}#${version}`,
      antes: null,
      despues: cuerpo,
      motivo,
    },
    201,
    cuerpo,
  );
  if (sufijoClave) escritura.idempotencia.clave = `${escritura.idempotencia.clave}${sufijoClave}`;
  await repo.registrarPublicacion(
    {
      edicionId,
      version,
      archivo,
      bytes: json.length,
      encuentros: cuerpo.encuentros,
      publicadoPor: c.var.usuario.id,
      publicadoEn: datos.publicadoEn,
    },
    escritura,
  );
  return cuerpo;
}
