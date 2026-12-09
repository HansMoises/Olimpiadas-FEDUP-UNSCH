import { useRef, useState } from 'react';
import { ErrorApi } from './cliente';

const MENSAJES: Record<number, string> = {
  400: 'Revisa los datos del formulario.',
  403: 'No tienes permiso para esta acción.',
  409: 'Ya existe un registro con esos datos o la edición está cerrada.',
  422: 'La operación no es válida en el estado actual.',
};

/**
 * Ejecuta una mutación con una clave de idempotencia estable mientras no tenga éxito:
 * si falla por red y se reintenta, se reutiliza la misma clave (RN-029).
 */
export function useMutacion() {
  const clave = useRef(crypto.randomUUID());
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function ejecutar<T>(accion: (clave: string) => Promise<T>): Promise<T | null> {
    setOcupado(true);
    setError(null);
    try {
      const r = await accion(clave.current);
      clave.current = crypto.randomUUID();
      return r;
    } catch (e) {
      if (e instanceof ErrorApi) {
        setError(e.mensajeServidor ?? MENSAJES[e.estado] ?? 'No se pudo completar la operación.');
        // Un rechazo definitivo del servidor no es un reintento: la siguiente acción lleva clave nueva.
        clave.current = crypto.randomUUID();
      } else {
        setError('Sin conexión. Puedes reintentar: la operación no se duplicará.');
      }
      return null;
    } finally {
      setOcupado(false);
    }
  }

  return { ejecutar, ocupado, error };
}
