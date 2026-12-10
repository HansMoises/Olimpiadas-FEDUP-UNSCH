import { useState } from 'react';
import {
  CatalogoSchema,
  EscuelaSchema,
  UsuarioAdminSchema,
  type UsuarioAdmin,
} from '@unsch/contracts';
import { ROLES, type Rol } from '@unsch/domain';
import { Info, Plus, UserPlus, X } from 'lucide-react';
import { z } from 'zod';
import { enviar } from '../../api/cliente';
import { useApi } from '../../api/useApi';
import { useMutacion } from '../../api/useMutacion';
import { Boton, Campo, MensajeError, claseCampo } from '../../components/Formulario';
import { SinAcceso } from './SinAcceso';

const Lista = UsuarioAdminSchema.array();
const Escuelas = EscuelaSchema.array();
const Cualquiera = z.unknown();
const EDICION = 'ed-2027';

export const NOMBRE_ROL: Record<Rol, string> = {
  ADMIN: 'Administrador general',
  ORGANIZADOR: 'Organizador',
  COORDINADOR: 'Coordinador de disciplina',
  DELEGADO: 'Delegado de escuela',
  REGISTRADOR: 'Responsable de resultados',
  VALIDADOR: 'Responsable de validación',
  COMUNICACIONES: 'Comunicaciones',
};
/** Alcance sugerido por rol (se puede cambiar). */
const ALCANCE_SUGERIDO: Record<Rol, 'GLOBAL' | 'ESCUELA' | 'DISCIPLINA'> = {
  ADMIN: 'GLOBAL',
  ORGANIZADOR: 'GLOBAL',
  COORDINADOR: 'DISCIPLINA',
  DELEGADO: 'ESCUELA',
  REGISTRADOR: 'DISCIPLINA',
  VALIDADOR: 'GLOBAL',
  COMUNICACIONES: 'GLOBAL',
};

interface Opciones {
  escuelas: { id: string; nombre: string }[];
  disciplinas: { id: string; nombre: string }[];
}

function ElegirRol({
  o,
  valor,
  cambiar,
}: {
  o: Opciones;
  valor: { rol: Rol; tipo: string; id: string };
  cambiar: (v: { rol: Rol; tipo: string; id: string }) => void;
}) {
  return (
    <>
      <Campo etiqueta="Rol">
        <select
          className={claseCampo}
          value={valor.rol}
          onChange={(e) =>
            cambiar({
              rol: e.target.value as Rol,
              tipo: ALCANCE_SUGERIDO[e.target.value as Rol],
              id: '',
            })
          }
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {NOMBRE_ROL[r]}
            </option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="Alcance">
        <select
          className={claseCampo}
          value={valor.tipo}
          onChange={(e) => cambiar({ ...valor, tipo: e.target.value, id: '' })}
        >
          <option value="GLOBAL">Todas las escuelas y disciplinas</option>
          <option value="ESCUELA">Una escuela</option>
          <option value="DISCIPLINA">Una disciplina</option>
        </select>
      </Campo>
      {valor.tipo !== 'GLOBAL' && (
        <Campo etiqueta={valor.tipo === 'ESCUELA' ? 'Escuela' : 'Disciplina'}>
          <select
            className={claseCampo}
            value={valor.id}
            onChange={(e) => cambiar({ ...valor, id: e.target.value })}
          >
            <option value="">Elige…</option>
            {(valor.tipo === 'ESCUELA' ? o.escuelas : o.disciplinas).map((x) => (
              <option key={x.id} value={x.id}>
                {x.nombre}
              </option>
            ))}
          </select>
        </Campo>
      )}
    </>
  );
}

const alcanceDe = (v: { tipo: string; id: string }) =>
  v.tipo === 'ESCUELA'
    ? { tipo: 'ESCUELA', escuelaId: v.id }
    : v.tipo === 'DISCIPLINA'
      ? { tipo: 'DISCIPLINA', disciplinaId: v.id }
      : { tipo: 'GLOBAL' };

function NuevoUsuario({ o, alCrear }: { o: Opciones; alCrear: () => void }) {
  const [correo, setCorreo] = useState('');
  const [nombre, setNombre] = useState('');
  const [rol, setRol] = useState<{ rol: Rol; tipo: string; id: string }>({
    rol: 'DELEGADO',
    tipo: 'ESCUELA',
    id: '',
  });
  const [motivo, setMotivo] = useState('');
  const m = useMutacion();
  const listo =
    correo.includes('@') && motivo.trim().length >= 3 && (rol.tipo === 'GLOBAL' || rol.id);
  const crear = async () => {
    const r = await m.ejecutar((k) =>
      enviar(
        'POST',
        '/admin/usuarios',
        { correo, nombre: nombre.trim() || null, rol: rol.rol, alcance: alcanceDe(rol), motivo },
        UsuarioAdminSchema,
        k,
      ),
    );
    if (r) {
      setCorreo('');
      setNombre('');
      setMotivo('');
      alCrear();
    }
  };
  return (
    <section className="space-y-3 rounded-lg border border-borde bg-white p-4 shadow-sm sm:p-5">
      <h2 className="flex items-center gap-2 font-titular text-xl font-bold uppercase">
        <UserPlus className="size-5 text-guindo" aria-hidden="true" /> Nueva cuenta
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Campo etiqueta="Correo institucional">
          <input
            type="email"
            autoComplete="off"
            className={claseCampo}
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            placeholder="nombre.apellido@unsch.edu.pe"
          />
        </Campo>
        <Campo etiqueta="Nombre (opcional)">
          <input
            className={claseCampo}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
          />
        </Campo>
        <ElegirRol o={o} valor={rol} cambiar={setRol} />
        <Campo etiqueta="Motivo">
          <input
            className={claseCampo}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ej.: Delegada de Ingeniería Civil 2027"
          />
        </Campo>
      </div>
      <MensajeError texto={m.error} />
      <Boton ocupado={m.ocupado} disabled={!listo} onClick={crear}>
        Crear cuenta
      </Boton>
    </section>
  );
}

function FilaUsuario({ u, o, alCambiar }: { u: UsuarioAdmin; o: Opciones; alCambiar: () => void }) {
  const [agregando, setAgregando] = useState(false);
  const [rol, setRol] = useState<{ rol: Rol; tipo: string; id: string }>({
    rol: 'VALIDADOR',
    tipo: 'GLOBAL',
    id: '',
  });
  const [motivo, setMotivo] = useState('');
  const m = useMutacion();
  const nombreAlcance = (a: UsuarioAdmin['asignaciones'][number]['alcance']) =>
    a.tipo === 'GLOBAL'
      ? 'Global'
      : a.tipo === 'ESCUELA'
        ? (o.escuelas.find((e) => e.id === a.escuelaId)?.nombre ?? a.escuelaId)
        : (o.disciplinas.find((d) => d.id === a.disciplinaId)?.nombre ?? a.disciplinaId);
  const revocar = async (asignacionId: string) => {
    const mot = window.prompt('Motivo de la revocación');
    if (!mot || mot.trim().length < 3) return;
    if (
      await m.ejecutar((k) =>
        enviar(
          'DELETE',
          `/admin/usuarios/${u.id}/roles/${asignacionId}`,
          { motivo: mot },
          Cualquiera,
          k,
        ),
      )
    )
      alCambiar();
  };
  const agregar = async () => {
    if (
      await m.ejecutar((k) =>
        enviar(
          'POST',
          `/admin/usuarios/${u.id}/roles`,
          { rol: rol.rol, alcance: alcanceDe(rol), motivo },
          Cualquiera,
          k,
        ),
      )
    ) {
      setAgregando(false);
      setMotivo('');
      alCambiar();
    }
  };
  return (
    <li className="space-y-2 rounded-lg border border-borde bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold [overflow-wrap:anywhere]">{u.nombre ?? u.correo}</p>
          {u.nombre && (
            <p className="text-xs text-grafito/70 [overflow-wrap:anywhere]">{u.correo}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setAgregando((x) => !x)}
          className="inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-sm font-semibold text-guindo hover:bg-gris"
        >
          <Plus className="size-4" aria-hidden="true" /> Rol
        </button>
      </div>
      <ul className="flex flex-wrap gap-2">
        {u.asignaciones.length === 0 && (
          <li className="text-xs text-grafito/70">Sin roles vigentes (no puede entrar).</li>
        )}
        {u.asignaciones.map((a) => (
          <li
            key={a.id}
            className="inline-flex items-center gap-1 rounded-full bg-gris py-1 pl-3 pr-1 text-xs"
          >
            <strong>{NOMBRE_ROL[a.rol]}</strong> · {nombreAlcance(a.alcance)}
            <button
              type="button"
              aria-label={`Revocar ${NOMBRE_ROL[a.rol]}`}
              onClick={() => revocar(a.id)}
              className="grid size-7 place-items-center rounded-full hover:bg-white"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      {agregando && (
        <div className="grid gap-3 border-t border-borde pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <ElegirRol o={o} valor={rol} cambiar={setRol} />
          <Campo etiqueta="Motivo">
            <input
              className={claseCampo}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
            />
          </Campo>
          <div className="sm:col-span-2 lg:col-span-4">
            <Boton
              ocupado={m.ocupado}
              disabled={motivo.trim().length < 3 || (rol.tipo !== 'GLOBAL' && !rol.id)}
              onClick={agregar}
            >
              Asignar rol
            </Boton>
          </div>
        </div>
      )}
      <MensajeError texto={m.error} />
    </li>
  );
}

/** HU-011: cuentas del panel y roles con alcance por escuela o disciplina. */
export function Usuarios() {
  const [v, setV] = useState(0);
  const lista = useApi('/admin/usuarios', Lista, v);
  const escuelas = useApi('/admin/escuelas', Escuelas);
  const catalogo = useApi(`/admin/catalogo/${EDICION}`, CatalogoSchema);
  if (lista.tipo === 'cargando') return <p className="text-sm text-grafito/70">Cargando…</p>;
  if (lista.tipo === 'error') return <SinAcceso error={lista.error} />;
  const o: Opciones = {
    escuelas:
      escuelas.tipo === 'listo'
        ? escuelas.datos.filter((e) => e.activa).map(({ id, nombre }) => ({ id, nombre }))
        : [],
    disciplinas:
      catalogo.tipo === 'listo'
        ? catalogo.datos.disciplinas.map(({ id, nombre }) => ({ id, nombre }))
        : [],
  };
  const recargar = () => setV((x) => x + 1);
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-guindo">Administración</p>
        <h1 className="font-titular text-3xl font-extrabold uppercase tracking-wide">
          Usuarios y roles
        </h1>
      </div>
      <div className="flex items-start gap-3 rounded-lg border border-alerta/50 bg-alerta/10 p-4 text-sm">
        <Info className="mt-0.5 size-5 shrink-0 text-dorado-texto" aria-hidden="true" />
        <p>
          Además de crear la cuenta aquí, agrega el mismo correo a la política de{' '}
          <strong>Cloudflare Access</strong> del panel; sin eso, la persona no podrá iniciar sesión.
          Cada rol con alcance de escuela o disciplina limita lo que la persona ve y modifica.
        </p>
      </div>
      <NuevoUsuario o={o} alCrear={recargar} />
      <section className="space-y-3">
        <h2 className="font-titular text-xl font-bold uppercase">Cuentas ({lista.datos.length})</h2>
        <ul className="grid gap-3 lg:grid-cols-2">
          {lista.datos.map((u) => (
            <FilaUsuario key={u.id} u={u} o={o} alCambiar={recargar} />
          ))}
        </ul>
      </section>
    </div>
  );
}
