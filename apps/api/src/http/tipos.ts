import type { Asignacion } from '@unsch/domain';
import type { ClienteAnaliticas } from '../adaptadores/analiticas';
import type {
  AlmacenInstantaneas,
  Repos,
  Usuario,
  VerificadorIdentidad,
} from '../aplicacion/puertos';

export interface Dependencias {
  /** Reloj inyectable (doc 16 §5). */
  ahora: () => Date;
  generarId: () => string;
  /** Construye los adaptadores para el entorno de la solicitud. `null` = identidad no configurada (falla cerrada). */
  verificador: (env: Env) => VerificadorIdentidad | null;
  repos: (env: Env) => Repos;
  /** `null` si el entorno no tiene bucket de instantáneas. */
  almacen: (env: Env) => AlmacenInstantaneas | null;
  /** Analíticas de la cuenta (opcional): solo con el secreto CF_ANALYTICS_TOKEN y CF_ACCOUNT_ID. */
  analiticas?: (env: Env) => ClienteAnaliticas | null;
}

export interface Variables {
  repos: Repos;
  usuario: Usuario;
  asignaciones: Asignacion[];
  /** Presentes en rutas idempotentes. */
  claveIdempotencia: string;
  huella: string;
}

export type Contexto = { Bindings: Env; Variables: Variables };
