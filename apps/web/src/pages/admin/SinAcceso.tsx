import { Link } from 'react-router';
import { Lock, ServerOff, ShieldAlert } from 'lucide-react';
import { ErrorApi } from '../../api/cliente';

const MENSAJES: Record<number, { titulo: string; texto: string; icono: typeof Lock }> = {
  401: {
    titulo: 'Inicia sesión',
    texto:
      'El panel es solo para organizadores. Ingresa con tu cuenta institucional a través de Cloudflare Access.',
    icono: Lock,
  },
  403: {
    titulo: 'Sin acceso',
    texto:
      'Tu cuenta no tiene un rol asignado. Pide a la administración de FEDUP UNSCH que te asigne uno.',
    icono: ShieldAlert,
  },
  503: {
    titulo: 'Acceso no disponible',
    texto: 'El acceso administrativo aún no está configurado en este entorno.',
    icono: ServerOff,
  },
};

export function SinAcceso({ error }: { error: Error }) {
  const estado = error instanceof ErrorApi ? error.estado : 0;
  const m = MENSAJES[estado] ?? {
    titulo: 'No se pudo cargar el panel',
    texto: 'Intenta de nuevo en unos minutos.',
    icono: ServerOff,
  };
  const Icono = m.icono;
  return (
    <section className="mx-auto max-w-lg py-16 text-center">
      <Icono className="mx-auto size-10 text-guindo" aria-hidden="true" />
      <h1 className="mt-4 font-titular text-3xl font-extrabold uppercase tracking-wide">
        {m.titulo}
      </h1>
      <p className="mt-2 text-sm text-grafito/80">{m.texto}</p>
      <Link
        to="/"
        className="mt-6 inline-block font-semibold text-guindo underline underline-offset-4"
      >
        Los visitantes no necesitan iniciar sesión — ver resultados públicos
      </Link>
    </section>
  );
}
