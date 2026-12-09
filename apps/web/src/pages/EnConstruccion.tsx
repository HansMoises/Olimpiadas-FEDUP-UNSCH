import { Construction } from 'lucide-react';

export function EnConstruccion({ titulo }: { titulo: string }) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 text-center">
      <Construction className="mx-auto size-10 text-guindo" aria-hidden="true" />
      <h1 className="mt-4 font-titular text-4xl font-extrabold uppercase tracking-wide">
        {titulo}
      </h1>
      <p className="mt-2 text-sm text-grafito/80">
        Esta sección se construye en un sprint posterior.
      </p>
    </section>
  );
}
