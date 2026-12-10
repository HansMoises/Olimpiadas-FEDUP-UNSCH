/** Consumo diario de la cuenta vía GraphQL Analytics API (token de solo lectura: Account Analytics Read). */
export interface ClienteAnaliticas {
  consumoDelDia(
    ahora: Date,
  ): Promise<{ diaUtc: string; workers: number; d1Leidas: number; d1Escritas: number }>;
}

const CONSULTA = `query Consumo($cuenta: String!, $desde: Time!, $hasta: Time!, $dia: Date!) {
  viewer {
    accounts(filter: { accountTag: $cuenta }) {
      workersInvocationsAdaptive(limit: 10000, filter: { datetime_geq: $desde, datetime_leq: $hasta }) {
        sum { requests }
      }
      d1AnalyticsAdaptiveGroups(limit: 10000, filter: { date_geq: $dia, date_leq: $dia }) {
        sum { rowsRead rowsWritten }
      }
    }
  }
}`;

type Respuesta = {
  data?: {
    viewer?: {
      accounts?: {
        workersInvocationsAdaptive?: { sum?: { requests?: number } }[];
        d1AnalyticsAdaptiveGroups?: { sum?: { rowsRead?: number; rowsWritten?: number } }[];
      }[];
    };
  };
  errors?: { message: string }[] | null;
};

export function clienteAnaliticas(
  token: string,
  cuenta: string,
  f: typeof fetch = fetch,
): ClienteAnaliticas {
  return {
    async consumoDelDia(ahora) {
      const diaUtc = ahora.toISOString().slice(0, 10);
      const r = await f('https://api.cloudflare.com/client/v4/graphql', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: CONSULTA,
          variables: {
            cuenta,
            desde: `${diaUtc}T00:00:00Z`,
            hasta: ahora.toISOString(),
            dia: diaUtc,
          },
        }),
      });
      if (!r.ok) throw new Error(`analiticas_http_${r.status}`);
      const j = (await r.json()) as Respuesta;
      if (j.errors?.length) throw new Error('analiticas_graphql');
      const a = j.data?.viewer?.accounts?.[0];
      const suma = <T>(xs: T[] | undefined, k: (x: T) => number | undefined) =>
        (xs ?? []).reduce((s, x) => s + (k(x) ?? 0), 0);
      return {
        diaUtc,
        workers: suma(a?.workersInvocationsAdaptive, (x) => x.sum?.requests),
        d1Leidas: suma(a?.d1AnalyticsAdaptiveGroups, (x) => x.sum?.rowsRead),
        d1Escritas: suma(a?.d1AnalyticsAdaptiveGroups, (x) => x.sum?.rowsWritten),
      };
    },
  };
}
