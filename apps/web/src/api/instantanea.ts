import { useEffect, useSyncExternalStore } from 'react';
import { DatosPublicosSchema, ManifiestoSchema, type DatosPublicos } from '@unsch/contracts';
import { esperaTrasError, intervaloConsulta } from './sondeo';

/**
 * Lectura pública (doc 30): un único almacén por edición consulta el manifiesto (TTL corto) con intervalo
 * adaptativo y descarga `datos.vN.json` (inmutable) solo cuando cambia la versión. La última instantánea se
 * guarda en el navegador para mostrarla al instante y seguir sirviendo sin red (modo degradado, RNF-004).
 * Base provisional `/api/v1/publico` hasta autorizar el dominio propio del bucket R2.
 */
const RESPALDO = '/api/v1/publico';
/** Producción: dominio propio de R2 con caché (ADR-002). Si falla, se usa la ruta del Worker como respaldo. */
const BASE = (import.meta.env['VITE_PUBLICO_BASE'] as string | undefined) ?? RESPALDO;

/** Manifiesto desde la base principal; ante un error de red o del servidor, desde el respaldo. */
async function pedirManifiesto(edicion: string): Promise<{ r: Response; base: string }> {
  try {
    const r = await fetch(`${BASE}/${edicion}/manifest.json`, { cache: 'no-cache' });
    if (r.ok || r.status === 404 || BASE === RESPALDO) return { r, base: BASE };
  } catch (e) {
    if (BASE === RESPALDO) throw e;
  }
  return {
    r: await fetch(`${RESPALDO}/${edicion}/manifest.json`, { cache: 'no-cache' }),
    base: RESPALDO,
  };
}

export type EstadoInstantanea =
  | { tipo: 'cargando' }
  | { tipo: 'sin_publicar' }
  | {
      tipo: 'listo';
      datos: DatosPublicos;
      /** Última verificación exitosa contra el servidor (o momento en que se guardó la copia local). */
      verificadoEn: Date;
      /** La última consulta falló: se muestran los datos guardados. */
      desactualizado: boolean;
      /** Aún no se verificó contra el servidor en esta visita (datos de la copia local). */
      desdeCopiaLocal: boolean;
    };

interface Almacen {
  estado: EstadoInstantanea;
  oyentes: Set<() => void>;
  usos: number;
  temporizador: ReturnType<typeof setTimeout> | undefined;
  fallos: number;
  enCurso: boolean;
}

const almacenes = new Map<string, Almacen>();
const claveLocal = (edicion: string) => `unsch-fedup:instantanea:${edicion}`;

function leerCopia(edicion: string): EstadoInstantanea {
  try {
    const crudo = globalThis.localStorage?.getItem(claveLocal(edicion));
    if (!crudo) return { tipo: 'cargando' };
    const { datos, verificadoEn } = JSON.parse(crudo) as { datos: unknown; verificadoEn: string };
    return {
      tipo: 'listo',
      datos: DatosPublicosSchema.parse(datos),
      verificadoEn: new Date(verificadoEn),
      desactualizado: false,
      desdeCopiaLocal: true,
    };
  } catch {
    return { tipo: 'cargando' };
  }
}

function guardarCopia(edicion: string, datos: DatosPublicos, verificadoEn: Date) {
  try {
    globalThis.localStorage?.setItem(
      claveLocal(edicion),
      JSON.stringify({ datos, verificadoEn: verificadoEn.toISOString() }),
    );
  } catch {
    // Sin espacio o almacenamiento bloqueado: se sigue sin copia local.
  }
}

function obtenerAlmacen(edicion: string): Almacen {
  let a = almacenes.get(edicion);
  if (!a) {
    a = {
      estado: leerCopia(edicion),
      oyentes: new Set(),
      usos: 0,
      temporizador: undefined,
      fallos: 0,
      enCurso: false,
    };
    almacenes.set(edicion, a);
  }
  return a;
}

function fijar(a: Almacen, e: EstadoInstantanea) {
  a.estado = e;
  for (const o of a.oyentes) o();
}

function programar(edicion: string, a: Almacen, ms: number) {
  clearTimeout(a.temporizador);
  if (a.usos > 0 && document.visibilityState === 'visible') {
    a.temporizador = setTimeout(() => void consultar(edicion), ms);
  }
}

async function consultar(edicion: string) {
  const a = obtenerAlmacen(edicion);
  if (a.enCurso) return;
  a.enCurso = true;
  const actual = a.estado.tipo === 'listo' ? a.estado.datos : null;
  try {
    const { r: rm, base } = await pedirManifiesto(edicion);
    if (rm.status === 404) {
      fijar(a, { tipo: 'sin_publicar' });
    } else {
      if (!rm.ok) throw new Error(`manifiesto ${rm.status}`);
      const m = ManifiestoSchema.parse(await rm.json());
      const ahora = new Date();
      if (m.version !== actual?.version) {
        const rd = await fetch(`${base}/${edicion}/${m.archivo}`);
        if (!rd.ok) throw new Error(`datos ${rd.status}`);
        const datos = DatosPublicosSchema.parse(await rd.json());
        guardarCopia(edicion, datos, ahora);
        fijar(a, {
          tipo: 'listo',
          datos,
          verificadoEn: ahora,
          desactualizado: false,
          desdeCopiaLocal: false,
        });
      } else if (a.estado.tipo === 'listo') {
        guardarCopia(edicion, a.estado.datos, ahora);
        fijar(a, {
          ...a.estado,
          verificadoEn: ahora,
          desactualizado: false,
          desdeCopiaLocal: false,
        });
      }
    }
    a.fallos = 0;
    programar(
      edicion,
      a,
      intervaloConsulta(a.estado.tipo === 'listo' ? a.estado.datos : null, Date.now()),
    );
  } catch {
    // Sin red o servidor caído: se conserva la última versión y se avisa (HU-001 CA3).
    a.fallos++;
    if (a.estado.tipo === 'listo') fijar(a, { ...a.estado, desactualizado: true });
    programar(edicion, a, esperaTrasError(a.fallos));
  } finally {
    a.enCurso = false;
  }
}

/** Fuerza una consulta inmediata (botón «Actualizar»). */
export function actualizarInstantanea(edicion = 'ed-2027') {
  const a = obtenerAlmacen(edicion);
  a.fallos = 0;
  void consultar(edicion);
}

export function useInstantanea(edicion = 'ed-2027'): EstadoInstantanea {
  const a = obtenerAlmacen(edicion);
  const estado = useSyncExternalStore(
    (oyente) => {
      a.oyentes.add(oyente);
      return () => a.oyentes.delete(oyente);
    },
    () => a.estado,
  );

  useEffect(() => {
    const al = obtenerAlmacen(edicion);
    al.usos++;
    // Una sola consulta por ciclo aunque varios componentes usen la instantánea (CA1).
    if (al.usos === 1) void consultar(edicion);
    const alCambiarVisibilidad = () => {
      if (document.visibilityState === 'visible') void consultar(edicion);
      else clearTimeout(al.temporizador);
    };
    const alVolverRed = () => void consultar(edicion);
    document.addEventListener('visibilitychange', alCambiarVisibilidad);
    window.addEventListener('online', alVolverRed);
    return () => {
      al.usos--;
      if (al.usos === 0) clearTimeout(al.temporizador);
      document.removeEventListener('visibilitychange', alCambiarVisibilidad);
      window.removeEventListener('online', alVolverRed);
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
