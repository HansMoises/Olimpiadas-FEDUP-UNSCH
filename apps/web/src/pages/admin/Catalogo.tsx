import { useState } from 'react';
import { CatalogoSchema, PruebaSchema, type Catalogo as TCatalogo } from '@unsch/contracts';
import type { TipoMarca } from '@unsch/domain';
import { CalendarDays } from 'lucide-react';
import { enviar } from '../../api/cliente';
import { useApi } from '../../api/useApi';
import { useMutacion } from '../../api/useMutacion';
import { Boton, MensajeError, claseCampo } from '../../components/Formulario';
import { SinAcceso } from './SinAcceso';

const RAMA: Record<string, string> = {
  VARONES: 'Varones',
  MUJERES: 'Mujeres',
  MIXTO: 'Mixto',
  POR_DEFINIR: 'Rama por definir',
};
const MARCA: Record<TipoMarca, string> = {
  MARCADOR: 'Marcador',
  TIEMPO: 'Tiempo',
  DISTANCIA: 'Distancia',
  PUNTOS: 'Puntos',
};
const MARCA_POR_ENCUENTRO: Record<string, TipoMarca> = {
  SERIE: 'TIEMPO',
  FINAL_CAMPO: 'DISTANCIA',
  EJECUCION: 'PUNTOS',
  COMBATE: 'MARCADOR',
  PARTIDO: 'MARCADOR',
};

type Competencia = TCatalogo['disciplinas'][number]['competencias'][number];

function NuevaPrueba({
  competencia,
  marca,
  alCrear,
}: {
  competencia: Competencia;
  marca: TipoMarca;
  alCrear: () => void;
}) {
  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState<TipoMarca>(marca);
  const m = useMutacion();
  const crear = async () => {
    const r = await m.ejecutar((k) =>
      enviar(
        'POST',
        `/admin/competencias/${competencia.id}/pruebas`,
        {
          nombre,
          tipoMarca: tipo,
          orden: competencia.pruebas.length,
          motivo: 'Configuración del catálogo',
        },
        PruebaSchema,
        k,
      ),
    );
    if (r) {
      setNombre('');
      alCrear();
    }
  };
  return (
    <div className="mt-2 flex flex-wrap items-start gap-2">
      <input
        aria-label="Nombre de la prueba"
        className={`${claseCampo} max-w-56`}
        placeholder="p. ej. 100 m libre"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
      />
      <select
        aria-label="Tipo de marca"
        className={`${claseCampo} max-w-36`}
        value={tipo}
        onChange={(e) => setTipo(e.target.value as TipoMarca)}
      >
        {Object.entries(MARCA).map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
      <Boton
        variante="secundario"
        ocupado={m.ocupado}
        disabled={nombre.trim().length < 2}
        onClick={crear}
      >
        Agregar prueba
      </Boton>
      <div className="w-full">
        <MensajeError texto={m.error} />
      </div>
    </div>
  );
}

export function Catalogo() {
  const [version, setVersion] = useState(0);
  const estado = useApi('/admin/catalogo/ed-2027', CatalogoSchema, version);
  if (estado.tipo === 'cargando')
    return <p className="text-sm text-grafito/70">Cargando catálogo…</p>;
  if (estado.tipo === 'error') return <SinAcceso error={estado.error} />;
  const { edicion, jornadas, disciplinas } = estado.datos;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-guindo">
          Catálogo · edición {edicion.numero}
        </p>
        <h1 className="font-titular text-3xl font-extrabold uppercase tracking-wide">
          {edicion.nombre}
        </h1>
        <p className="mt-1 text-sm text-grafito/80">
          Estado: <strong>{edicion.estado}</strong> · Fechas:{' '}
          {edicion.fechaInicio ?? 'por confirmar'} – {edicion.fechaFin ?? 'por confirmar'}
        </p>
      </div>

      <section className="rounded-lg border border-borde bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 font-titular text-xl font-bold uppercase tracking-wide">
          <CalendarDays className="size-5 text-guindo" aria-hidden="true" /> Jornadas
        </h2>
        <ol className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {jornadas.map((j) => (
            <li key={j.numero} className="rounded-lg bg-gris px-3 py-2 text-sm">
              <span className="font-titular font-bold text-guindo">D{j.numero}</span> ·{' '}
              {j.descripcion}
              <span className="block text-xs text-grafito/70">
                {j.fecha ?? 'Fecha por confirmar'}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {(['COLECTIVA', 'INDIVIDUAL'] as const).map((tipo) => (
        <section key={tipo} className="space-y-3">
          <h2 className="font-titular text-2xl font-bold uppercase tracking-wide">
            {tipo === 'COLECTIVA' ? 'Disciplinas colectivas' : 'Disciplinas individuales'}
          </h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {disciplinas
              .filter((d) => d.tipo === tipo)
              .map((d) => (
                <article
                  key={d.id}
                  className="rounded-lg border border-borde bg-white p-4 shadow-sm"
                >
                  <h3 className="font-titular text-lg font-bold uppercase">{d.nombre}</h3>
                  {d.competencias.map((c) => (
                    <div key={c.id} className="mt-3 border-t border-borde pt-3">
                      <p className="text-sm font-semibold">
                        {RAMA[c.rama]} ·{' '}
                        <span className="font-normal text-grafito/70">{c.categoria}</span>
                      </p>
                      {c.pruebas.length === 0 ? (
                        <p className="mt-1 text-xs text-dorado-texto">Sin pruebas configuradas.</p>
                      ) : (
                        <ul className="mt-1 flex flex-wrap gap-1.5">
                          {c.pruebas.map((p) => (
                            <li key={p.id} className="rounded-full bg-gris px-2.5 py-0.5 text-xs">
                              {p.nombre}{' '}
                              <span className="text-grafito/70">· {MARCA[p.tipoMarca]}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {tipo === 'INDIVIDUAL' && (
                        <NuevaPrueba
                          competencia={c}
                          marca={MARCA_POR_ENCUENTRO[d.tipoEncuentro] ?? 'MARCADOR'}
                          alCrear={() => setVersion((v) => v + 1)}
                        />
                      )}
                    </div>
                  ))}
                </article>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
