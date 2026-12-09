import type { ReactNode } from 'react';

export const claseCampo =
  'min-h-11 w-full rounded-lg border border-borde bg-white px-3 text-sm focus:border-guindo focus:outline-none';

export function Campo({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <label className="block text-xs font-semibold text-grafito/80">
      {etiqueta}
      <div className="mt-1">{children}</div>
    </label>
  );
}

export function Boton({
  children,
  ocupado,
  variante = 'primario',
  ...props
}: {
  children: ReactNode;
  ocupado?: boolean;
  variante?: 'primario' | 'secundario';
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const estilo =
    variante === 'primario'
      ? 'bg-guindo text-white hover:bg-guindo-oscuro'
      : 'border border-guindo text-guindo hover:bg-guindo/5';
  return (
    <button
      {...props}
      disabled={ocupado || props.disabled}
      className={`min-h-11 rounded-lg px-4 text-sm font-semibold disabled:opacity-60 ${estilo} ${props.className ?? ''}`}
    >
      {ocupado ? 'Guardando…' : children}
    </button>
  );
}

export function MensajeError({ texto }: { texto: string | null }) {
  if (!texto) return null;
  return (
    <p role="alert" className="rounded-lg bg-envivo/10 px-3 py-2 text-sm font-medium text-envivo">
      {texto}
    </p>
  );
}
