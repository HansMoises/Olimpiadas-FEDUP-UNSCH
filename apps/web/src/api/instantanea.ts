import { useEffect, useRef, useState } from 'react';
import { DatosPublicosSchema, ManifiestoSchema, type DatosPublicos } from '@unsch/contracts';

/**
 * Lectura pública (doc 30): el manifiesto (TTL corto) se consulta cada 45 s solo con la pestaña visible;
 * los datos `datos.vN.json` son inmutables y se descargan una vez por versión.
 * Base provisional `/api/v1/publico` hasta autorizar el dominio propio del bucket R2.
 */
const BASE = (import.meta.env['VITE_PUBLICO_BASE'] as string | undefined) ?? '/api/v1/publico';
const INTERVALO_MS = 45_000;

export type EstadoInstantanea =
  | { tipo: 'cargando' }
  | { tipo: 'sin_publicar' }
  | { tipo: 'listo'; datos: DatosPublicos; verificadoEn: Date; desactualizado: boolean };

export function useInstantanea(edicion = 'ed-2027'): EstadoInstantanea {
  const [estado, setEstado] = useState<EstadoInstantanea>({ tipo: 'cargando' });
  const version = useRef<number | null>(null);

  useEffect(() => {
    let vivo = true;
    let temporizador: ReturnType<typeof setTimeout> | undefined;

    async function consultar() {
      try {
        const rm = await fetch(`${BASE}/${edicion}/manifest.json`, { cache: 'no-cache' });
        if (rm.status === 404) {
          if (vivo) setEstado({ tipo: 'sin_publicar' });
        } else {
          const m = ManifiestoSchema.parse(await rm.json());
          if (m.version !== version.current) {
            const rd = await fetch(`${BASE}/${edicion}/${m.archivo}`);
            const datos = DatosPublicosSchema.parse(await rd.json());
            version.current = m.version;
            if (vivo)
              setEstado({ tipo: 'listo', datos, verificadoEn: new Date(), desactualizado: false });
          } else if (vivo) {
            setEstado((e) =>
              e.tipo === 'listo' ? { ...e, verificadoEn: new Date(), desactualizado: false } : e,
            );
          }
        }
      } catch {
        // Sin red: se conserva la última versión y se avisa (HU-001 CA3).
        if (vivo) setEstado((e) => (e.tipo === 'listo' ? { ...e, desactualizado: true } : e));
      }
      if (vivo && document.visibilityState === 'visible')
        temporizador = setTimeout(consultar, INTERVALO_MS);
    }

    const alCambiarVisibilidad = () => {
      clearTimeout(temporizador);
      if (document.visibilityState === 'visible') void consultar();
    };
    void consultar();
    document.addEventListener('visibilitychange', alCambiarVisibilidad);
    return () => {
      vivo = false;
      clearTimeout(temporizador);
      document.removeEventListener('visibilitychange', alCambiarVisibilidad);
    };
  }, [edicion]);

  return estado;
}

export const horaLima = (iso: string) =>
  new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));

export const fechaLima = (iso: string) =>
  new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(iso));

export const claveDiaLima = (iso: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date(iso));
