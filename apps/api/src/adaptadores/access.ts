import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import type { Identidad, VerificadorIdentidad } from '../aplicacion/puertos';

/** Caché de JWKS por equipo, compartida entre solicitudes del mismo isolate. */
const jwksPorEquipo = new Map<string, JWTVerifyGetKey>();

export interface ConfigAccess {
  /** p. ej. `mi-equipo.cloudflareaccess.com` */
  dominioEquipo: string;
  /** Etiqueta AUD de la aplicación de Access. */
  audiencia: string;
  /** Inyectable en pruebas; por defecto, las claves públicas del equipo. */
  claves?: JWTVerifyGetKey;
}

/** Verifica `Cf-Access-Jwt-Assertion` (RS256, emisor, audiencia y expiración). ADR-004. */
export function verificadorAccess(cfg: ConfigAccess): VerificadorIdentidad {
  const emisor = `https://${cfg.dominioEquipo}`;
  const claves =
    cfg.claves ??
    jwksPorEquipo.get(emisor) ??
    (() => {
      const jwks = createRemoteJWKSet(new URL(`${emisor}/cdn-cgi/access/certs`));
      jwksPorEquipo.set(emisor, jwks);
      return jwks;
    })();

  return {
    async verificar(solicitud) {
      const token = solicitud.headers.get('Cf-Access-Jwt-Assertion');
      if (!token) return null;
      try {
        const { payload } = await jwtVerify(token, claves, {
          issuer: emisor,
          audience: cfg.audiencia,
          algorithms: ['RS256'],
        });
        const correo = typeof payload['email'] === 'string' ? payload['email'].toLowerCase() : null;
        if (!correo) return null;
        const nombre = typeof payload['name'] === 'string' ? payload['name'] : null;
        return { correo, nombre } satisfies Identidad;
      } catch {
        return null;
      }
    },
  };
}

/** Solo desarrollo local (APP_ENV = local): identidad tomada de la cabecera `X-Dev-Usuario`. */
export function verificadorDesarrollo(): VerificadorIdentidad {
  return {
    async verificar(solicitud) {
      const correo = solicitud.headers.get('X-Dev-Usuario')?.trim().toLowerCase();
      return correo ? { correo, nombre: null } : null;
    },
  };
}
