import { useEffect, useState } from 'react';
import type { z } from 'zod';
import { ErrorApi, obtener } from './cliente';

export type EstadoCarga<T> =
  { tipo: 'cargando' } | { tipo: 'listo'; datos: T } | { tipo: 'error'; error: ErrorApi | Error };

export function useApi<T>(ruta: string, esquema: z.ZodType<T>, version = 0): EstadoCarga<T> {
  const [estado, setEstado] = useState<EstadoCarga<T>>({ tipo: 'cargando' });
  useEffect(() => {
    const ctrl = new AbortController();
    setEstado({ tipo: 'cargando' });
    obtener(ruta, esquema, ctrl.signal)
      .then((datos) => setEstado({ tipo: 'listo', datos }))
      .catch((error: unknown) => {
        if (!ctrl.signal.aborted)
          setEstado({
            tipo: 'error',
            error: error instanceof Error ? error : new Error(String(error)),
          });
      });
    return () => ctrl.abort();
  }, [ruta, esquema, version]);
  return estado;
}
