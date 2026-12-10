import { useMemo, useState } from 'react';
import {
  EmisionSchema,
  PaginaAuditoriaSchema,
  type DatosPublicos,
  type PaginaAuditoria,
} from '@unsch/contracts';
import { FileDown, FileText } from 'lucide-react';
import { enviar, ErrorApi, obtener } from '../../api/cliente';
import { useInstantanea } from '../../api/instantanea';
import { Campo, claseCampo } from '../../components/Formulario';
import {
  diaLima,
  REPORTES,
  type DefReporte,
  type Filtros,
  type Incidencia,
} from '../../reportes/catalogo';
import { nombreArchivo, type Emision } from '../../reportes/modelo';

const EDICION_NOMBRE = '18° Juegos Inter Escuelas 2027';
const RAMA: Record<string, string> = {
  VARONES: 'Varones',
  MUJERES: 'Mujeres',
  MIXTO: 'Mixto',
  POR_DEFINIR: '',
};
const GRUPOS: DefReporte['grupo'][] = [
  'Programación',
  'Competencia',
  'Resultados',
  'Clasificaciones',
  'Informes',
];
const INCIDENCIAS: Record<string, string> = {
  ENCUENTRO_REPROGRAMADO: 'Reprogramación de encuentro',
  RESULTADO_RECHAZADO: 'Resultado rechazado',
  RESULTADO_IND_RECHAZADO: 'Resultado individual rechazado',
  RESULTADO_CORRECCION: 'Corrección de resultado',
  RESULTADO_IND_CORRECCION: 'Corrección de resultado individual',
};
const ETIQUETA_FILTRO = {
  fecha: 'fecha',
  escuela: 'escuela',
  competencia: 'competencia',
  sede: 'sede',
} as const;

/** Recorre la auditoría (hasta 2000 eventos) y extrae las incidencias. */
async function cargarIncidencias(): Promise<Incidencia[]> {
  const lista: Incidencia[] = [];
  let antesDe: number | null = null;
  for (let i = 0; i < 40; i++) {
    const p: PaginaAuditoria = await obtener(
      `/admin/auditoria${antesDe ? `?antesDe=${antesDe}` : ''}`,
      PaginaAuditoriaSchema,
    );
    for (const r of p.registros) {
      const accion = INCIDENCIAS[r.accion];
      if (accion)
        lista.push({
          instante: r.instante,
          accion,
          entidad: r.entidad,
          motivo: r.motivo,
          usuario: r.usuario,
        });
    }
    if (p.siguiente === null) break;
    antesDe = p.siguiente;
  }
  return lista.reverse();
}

async function logos() {
  const leer = async (ruta: string) => new Uint8Array(await (await fetch(ruta)).arrayBuffer());
  try {
    return { unsch: await leer('/logos/unsch.png'), fedup: await leer('/logos/fedup-unsch.png') };
  } catch {
    return null;
  }
}

function descargar(contenido: Blob | Uint8Array, nombre: string, tipo: string) {
  const blob =
    contenido instanceof Blob ? contenido : new Blob([contenido as BlobPart], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function Tarjeta({ r, datos, filtros }: { r: DefReporte; datos: DatosPublicos; filtros: Filtros }) {
  const [ocupado, setOcupado] = useState<'' | 'docx' | 'pdf'>('');
  const [error, setError] = useState<string | null>(null);
  const faltan = r.obligatorios.filter(
    (f) => !filtros[f === 'fecha' ? 'fecha' : (`${f}Id` as keyof Filtros)],
  );
  const propios: Filtros = Object.fromEntries(
    r.filtros
      .map((f) => {
        const k = (f === 'fecha' ? 'fecha' : `${f}Id`) as keyof Filtros;
        return [k, filtros[k]];
      })
      .filter(([, v]) => v),
  );

  const generar = async (formato: 'docx' | 'pdf') => {
    setOcupado(formato);
    setError(null);
    try {
      const incidencias = r.usaAuditoria ? await cargarIncidencias() : undefined;
      const documento = r.construir({
        datos,
        filtros: propios,
        ...(incidencias ? { incidencias } : {}),
      });
      const reg = await enviar(
        'POST',
        '/admin/reportes/emisiones',
        {
          reporteId: r.id,
          titulo: r.titulo,
          formato,
          tipo: r.tipo,
          filtros: documento.filtros,
          versionDatos: datos.version,
        },
        EmisionSchema,
        crypto.randomUUID(),
      );
      const emision: Emision = {
        ...reg,
        edicion: EDICION_NOMBRE,
        versionDatos: datos.version,
        publicadoEn: datos.publicadoEn,
        demostrativo: datos.demostrativo,
      };
      const imagenes = await logos();
      if (formato === 'pdf') {
        const { renderPdf } = await import('../../reportes/pdf');
        descargar(
          renderPdf(documento, emision, imagenes),
          nombreArchivo(documento, emision, 'pdf'),
          'application/pdf',
        );
      } else {
        const { renderWord } = await import('../../reportes/word');
        descargar(
          await renderWord(documento, emision, imagenes),
          nombreArchivo(documento, emision, 'docx'),
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        );
      }
    } catch (e) {
      setError(
        e instanceof ErrorApi
          ? e.estado === 403
            ? r.usaAuditoria
              ? 'Requiere permiso para ver la auditoría.'
              : 'No tienes permiso para emitir reportes.'
            : (e.mensajeServidor ?? 'No se pudo registrar la emisión.')
          : 'No se pudo generar el documento.',
      );
    } finally {
      setOcupado('');
    }
  };

  return (
    <li className="flex flex-col justify-between gap-3 rounded-lg border border-borde bg-white p-4 shadow-sm">
      <div>
        <div className="flex items-start justify-between gap-2">
          <p className="font-semibold">
            <span className="mr-1 text-guindo">{r.numero}.</span> {r.titulo}
          </p>
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${r.tipo === 'OFICIAL' ? 'bg-guindo text-white' : 'bg-gris text-grafito'}`}
          >
            {r.tipo === 'OFICIAL' ? 'Oficial' : 'Informativo'}
          </span>
        </div>
        {r.filtros.length > 0 && (
          <p className="mt-1 text-xs text-grafito/70">
            Filtro: {r.filtros.map((f) => ETIQUETA_FILTRO[f]).join(', ')}
            {r.obligatorios.length > 0 ? ' (obligatorio)' : ' (opcional)'}
          </p>
        )}
        {faltan.length > 0 && (
          <p className="mt-1 text-xs font-semibold text-dorado-texto">
            Elige {faltan.map((f) => ETIQUETA_FILTRO[f]).join(' y ')} arriba.
          </p>
        )}
        {error && (
          <p role="alert" className="mt-1 text-xs font-semibold text-envivo">
            {error}
          </p>
        )}
      </div>
      <div className="flex gap-2">
        {(['docx', 'pdf'] as const).map((f) => (
          <button
            key={f}
            type="button"
            disabled={faltan.length > 0 || ocupado !== ''}
            onClick={() => generar(f)}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-borde px-3 text-sm font-semibold hover:bg-gris disabled:opacity-50"
          >
            {f === 'docx' ? (
              <FileText className="size-4 text-blue-800" aria-hidden="true" />
            ) : (
              <FileDown className="size-4 text-guindo" aria-hidden="true" />
            )}
            {ocupado === f ? 'Generando…' : f === 'docx' ? 'Word' : 'PDF'}
          </button>
        ))}
      </div>
    </li>
  );
}

export function Reportes() {
  const estado = useInstantanea();
  const [filtros, setFiltros] = useState<Filtros>({});
  const datos = estado.tipo === 'listo' ? estado.datos : null;
  const dias = useMemo(
    () =>
      [
        ...new Set((datos?.encuentros ?? []).flatMap((e) => (e.inicio ? [diaLima(e.inicio)] : []))),
      ].sort(),
    [datos],
  );
  const poner = (k: keyof Filtros, v: string) => setFiltros((f) => ({ ...f, [k]: v || undefined }));

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-guindo">Reportes</p>
        <h1 className="font-titular text-3xl font-extrabold uppercase tracking-wide">
          Reportes institucionales
        </h1>
        <p className="mt-1 text-sm text-grafito/75">
          Se generan en tu navegador con los resultados publicados. Cada emisión queda registrada
          con un código y tu nombre como responsable.
        </p>
      </div>
      {estado.tipo === 'cargando' && (
        <p className="text-sm text-grafito/70">Cargando datos publicados…</p>
      )}
      {estado.tipo === 'sin_publicar' && (
        <p className="rounded-lg border border-borde bg-white p-6 text-sm text-grafito/75">
          Aún no hay una publicación: publica la programación para emitir reportes.
        </p>
      )}
      {datos && (
        <>
          <section
            className="flex flex-wrap gap-3 rounded-lg border border-borde bg-white p-4 shadow-sm"
            aria-label="Filtros"
          >
            <Campo etiqueta="Fecha">
              <select
                className={`${claseCampo} w-48`}
                value={filtros.fecha ?? ''}
                onChange={(e) => poner('fecha', e.target.value)}
              >
                <option value="">—</option>
                {dias.map((d) => (
                  <option key={d} value={d}>
                    {d.split('-').reverse().join('/')}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Escuela">
              <select
                className={`${claseCampo} w-64`}
                value={filtros.escuelaId ?? ''}
                onChange={(e) => poner('escuelaId', e.target.value)}
              >
                <option value="">—</option>
                {datos.escuelas.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nombre}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Competencia">
              <select
                className={`${claseCampo} w-60`}
                value={filtros.competenciaId ?? ''}
                onChange={(e) => poner('competenciaId', e.target.value)}
              >
                <option value="">—</option>
                {datos.competencias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {[c.disciplina, RAMA[c.rama]].filter(Boolean).join(' ')}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Sede">
              <select
                className={`${claseCampo} w-52`}
                value={filtros.sedeId ?? ''}
                onChange={(e) => poner('sedeId', e.target.value)}
              >
                <option value="">—</option>
                {datos.sedes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </Campo>
            <p className="w-full text-xs text-grafito/70">
              Datos: publicación v{datos.version}
              {datos.demostrativo && ' · los documentos se marcarán como DATOS DEMOSTRATIVOS'}
            </p>
          </section>
          {GRUPOS.map((g) => (
            <section key={g} className="space-y-3">
              <h2 className="font-titular text-xl font-bold uppercase">{g}</h2>
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {REPORTES.filter((r) => r.grupo === g).map((r) => (
                  <Tarjeta key={r.id} r={r} datos={datos} filtros={filtros} />
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
