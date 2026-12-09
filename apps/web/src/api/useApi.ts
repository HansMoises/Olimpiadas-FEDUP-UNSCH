import { useEffect, useRef, useState } from 'react';
import type { z } from 'zod';
import { ErrorApi, obtener } from './cliente';

export type EstadoCarga<T> =
  { tipo: 'cargando' } | { tipo: 'listo'; datos: T } | { tipo: 'error'; error: ErrorApi | Error };

/**
 * Carga `ruta` y valida la respuesta. Solo vuelve a cargar si cambian `ruta` o `version`:
 * el esquema se guarda en una ref para que pasar `Esquema.array()` en línea no provoque un bucle.
 */
export function useApi<T>(ruta: string, esquema: z.ZodType<T>, version = 0): EstadoCarga<T> {
  const [estado, setEstado] = useState<EstadoCarga<T>>({ tipo: 'cargando' });
  const esquemaRef = useRef(esquema);
  esquemaRef.current = esquema;

  useEffect(() => {
    const ctrl = new AbortController();
    setEstado({ tipo: 'cargando' });
    obtener(ruta, esquemaRef.current, ctrl.signal)
      .then((datos) => setEstado({ tipo: 'listo', datos }))
      .catch((error: unknown) => {
        if (!ctrl.signal.aborted)
          setEstado({
            tipo: 'error',
            error: error instanceof Error ? error : new Error(String(error)),
          });
      });
    return () => ctrl.abort();
  }, [ruta, version]);

  return estado;
}
