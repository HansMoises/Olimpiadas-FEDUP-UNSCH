import type { Context } from 'hono';
import { planificarSincronizacion } from '../aplicacion/llaves';
import { crearEscritura } from './escritura';
import type { Contexto, Dependencias } from './tipos';

/**
 * Sincroniza la llave de la competencia (idempotente): crea, actualiza o elimina encuentros sin resultados.
 * `sufijoClave` separa la idempotencia cuando la dispara otra acción (crear la llave o validar un resultado).
 */
export async function sincronizarLlave(
  deps: Dependencias,
  c: Context<Contexto>,
  competenciaId: string,
  sufijoClave = '',
) {
  const repo = c.var.repos.llaves;
  const l = await repo.llave(competenciaId);
  if (!l) return { hayCambios: false, conflictos: new Map<string, string>() };
  const plan = planificarSincronizacion(l, deps.generarId);
  if (plan.hayCambios) {
    const resumen = {
      nuevos: plan.cambios.nuevos.length,
      actualizados: plan.cambios.actualizados.length,
      eliminados: plan.cambios.eliminados.length,
    };
    const escritura = crearEscritura(
      deps,
      c,
      {
        accion: 'LLAVE_SINCRONIZADA',
        entidad: 'llave',
        entidadId: l.id,
        antes: null,
        despues: resumen,
        motivo: 'Avance automático de la llave',
      },
      200,
      resumen,
    );
    if (sufijoClave) escritura.idempotencia.clave = `${escritura.idempotencia.clave}${sufijoClave}`;
    await repo.aplicar(plan.cambios, escritura);
  }
  return { hayCambios: plan.hayCambios, conflictos: plan.conflictos };
}
