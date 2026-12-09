import { describe, expect, it } from 'vitest';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { verificadorAccess } from './access';

const equipo = 'fedup.cloudflareaccess.com';
const aud = 'aud-de-prueba';

async function preparar() {
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const jwk = { ...(await exportJWK(publicKey)), kid: 'k1', alg: 'RS256' };
  const v = verificadorAccess({
    dominioEquipo: equipo,
    audiencia: aud,
    claves: createLocalJWKSet({ keys: [jwk] }),
  });
  const firmar = (
    claims: Record<string, unknown>,
    opts: { iss?: string; aud?: string; exp?: string } = {},
  ) =>
    new SignJWT(claims)
      .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
      .setIssuer(opts.iss ?? `https://${equipo}`)
      .setAudience(opts.aud ?? aud)
      .setIssuedAt()
      .setExpirationTime(opts.exp ?? '5m')
      .sign(privateKey);
  const req = (token?: string) =>
    new Request('https://x/api', token ? { headers: { 'Cf-Access-Jwt-Assertion': token } } : {});
  return { v, firmar, req };
}

describe('Verificador de Cloudflare Access (CA1)', () => {
  it('acepta un JWT válido y normaliza el correo', async () => {
    const { v, firmar, req } = await preparar();
    expect(await v.verificar(req(await firmar({ email: 'Admin@UNSCH.edu.pe' })))).toEqual({
      correo: 'admin@unsch.edu.pe',
      nombre: null,
    });
  });

  it('rechaza sin token, otra audiencia, otro emisor, caducado o sin correo', async () => {
    const { v, firmar, req } = await preparar();
    expect(await v.verificar(req())).toBeNull();
    expect(await v.verificar(req(await firmar({ email: 'a@b.pe' }, { aud: 'otra' })))).toBeNull();
    expect(
      await v.verificar(req(await firmar({ email: 'a@b.pe' }, { iss: 'https://otro.com' }))),
    ).toBeNull();
    expect(await v.verificar(req(await firmar({ email: 'a@b.pe' }, { exp: '-1m' })))).toBeNull();
    expect(await v.verificar(req(await firmar({})))).toBeNull();
    expect(await v.verificar(req('no.es.jwt'))).toBeNull();
  });

  it('rechaza un JWT firmado con otra clave', async () => {
    const { v, req } = await preparar();
    const otra = await generateKeyPair('RS256');
    const falso = await new SignJWT({ email: 'a@b.pe' })
      .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
      .setIssuer(`https://${equipo}`)
      .setAudience(aud)
      .setExpirationTime('5m')
      .sign(otra.privateKey);
    expect(await v.verificar(req(falso))).toBeNull();
  });
});
