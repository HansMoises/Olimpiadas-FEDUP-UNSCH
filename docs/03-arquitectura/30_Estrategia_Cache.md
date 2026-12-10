# 30 — Estrategia de lectura pública y caché (análisis de viabilidad)

## 1. El problema en números
Supuestos de cálculo (hipotéticos y explícitos; se recalibrarán con datos reales):
- Un visitante abre ~15 vistas al día y cada vista pide ~3 recursos de datos → 45 solicitudes.
- Durante 20 minutos sigue un encuentro en vivo con polling cada 45 s → ~27 solicitudes.
- **Total ≈ 72 solicitudes de datos por visitante y día de competencia.**

| Visitantes/día | Solicitudes de datos/día | ¿Caben en Workers Free (100 000/día, compartidas)? |
|---|---|---|
| 1 000 | 72 000 | Apenas, sin margen para administración ni otros proyectos |
| 5 000 | 360 000 | **No** (3,6×) |
| 10 000 | 720 000 | **No** (7,2×) |
| 25 000 | 1,8 M | **No** |
| 50 000 | 3,6 M | **No** |
| 100 000 | 7,2 M | **No** |

**Conclusión:** si el público consulta datos a través de un Worker (aunque este lea de KV o de la Cache API), el plan Free se agota con unos ~1 300 visitantes diarios. La consulta pública **no debe invocar Workers**. Esto confirma el requisito §34 del prompt maestro.

## 2. Arquitectura en tres planos

```
[Admin] → Worker API (Hono) → D1            ← plano de escritura (bajo volumen)
                 │
                 └─ publicar() → genera instantáneas JSON versionadas  ← plano de publicación
                                    │
[Público] → CDN → instantáneas estáticas (sin Worker)      ← plano de consulta
```

### Formato de publicación
- `manifest.json` (TTL corto, 15–30 s): `{ edicion, version, generadoEn, publicadoEn, archivos: { resultados: "resultados.v123.json", … } }`.
- Archivos de datos **con versión en el nombre** e inmutables (`Cache-Control: public, max-age=31536000, immutable`).
- El cliente consulta solo el manifiesto en cada ciclo de polling y descarga un archivo únicamente si cambió su versión. Esto reduce las solicitudes que no se sirven desde caché casi exclusivamente al manifiesto.

## 3. Alternativas para servir las instantáneas

| Opción | Cómo funciona | Latencia de publicación | Costo/cuota | Riesgos |
|---|---|---|---|---|
| **A. Static Assets del Worker** | Cada publicación genera los JSON y **despliega** una nueva versión (CI o wrangler) | 1–3 min (build y despliegue) | Gratis e ilimitado | Un despliegue por publicación; las publicaciones se agrupan cada 1–2 min; dependencia de CI durante el evento; retención de 100 versiones (no impide desplegar) |
| **B. R2 + dominio personalizado + caché CDN** | El Worker de publicación escribe los JSON en R2 (Clase A); el público lee `datos.olimpiadas…` desde el CDN | Segundos más el TTL del manifiesto | Fallos de caché = Clase B. Estimado: 3 manifiestos × (86 400/30) × ~2 PoP ≈ 17 k/día ≈ **0,5 M/mes** ≪ 10 M | Posible requisito de método de pago (PV-16). JSON **no** se cachea por defecto: requiere una Cache Rule (disponible en Free) |
| C. Worker + KV/Cache API | El Worker responde cada lectura | Inmediata | **Cada lectura es una invocación** → inviable (ver §1) | Agota la cuota |

### Recomendación (ADR-002, pendiente de aprobación)
1. **Principal: B (R2 + CDN)**, si la activación de R2 no exige un cargo ni un compromiso que el solicitante no autorice. Ofrece la mejor frescura (≈ 30–60 s) con costo cero dentro de la cuota.
2. **Respaldo permanente: A.** La SPA en Static Assets incluye la última instantánea consolidada (al menos diaria). Es la **ruta estática que sigue funcionando** si la API, D1 o R2 fallan (requisito §34 y §37).
3. **C queda descartada** para el público. Solo se usa para el plano administrativo.

Si R2 no se autoriza, se opera solo con A, publicando por lotes cada 2 min durante las competencias (frescura ≤ 3–4 min).

## 4. Polling adaptativo (cliente)
| Recurso | Frecuencia del manifiesto |
|---|---|
| Encuentros en curso | 30–60 s |
| Programación | 2–5 min |
| Clasificación | 1–3 min |
| Medallero, escuelas, reglamentos, historial | Por cambio de versión |

Además: pausa con `document.hidden`, backoff exponencial con jitter ante errores, botón «Actualizar», indicador «Actualizado hace X» y aviso «sin conexión / datos desactualizados». Los estados provisional, validado y publicado se distinguen visualmente.

## 5. Verificaciones obligatorias antes de comprometer la arquitectura (Sprint 2)
1. Comprobar en las analíticas que las solicitudes a Static Assets no suman a la cuota de Workers.
2. Comprobar que la Cache Rule sobre el dominio R2 cachea JSON y respeta `Cache-Control`.
3. Medir la latencia real de despliegue de la opción A.
4. Prueba k6 a pequeña escala en staging (no en producción).

Hasta completarlas, ninguna capacidad de usuarios se declara comprobada.

## 6. Resultados de las verificaciones (Sprint 2, 2026-12-09, staging en workers.dev)
| # | Verificación | Resultado | Evidencia |
|---|---|---|---|
| 1 | Las solicitudes a Static Assets no suman a la cuota de Workers | **Aprobada** | 200 solicitudes a `/`, `/medallero`, logo y JS generaron **0** invocaciones; Workers Observability registró solo rutas `/api/*` (26) |
| 2 | Cache Rule sobre el dominio R2 cachea JSON y respeta `Cache-Control` | **Aprobada (2026-12-10)** | Regla «UNSCH FEDUP - datos públicos» (`http.host eq "datos-juegos.mesa-maestra.site"`, elegible para caché, TTL del origen). Con GET: `datos.vN.json` → `HIT` (Age ≈ 40 min, inmutable); `manifest.json` → `REVALIDATED`/`HIT` cada 15 s. Nota: con HEAD Cloudflare responde `DYNAMIC`; verificar siempre con GET |
| 3 | Latencia real de despliegue de la opción A | **Medida: ~22 s** | 21 s de `wrangler deploy` + 0,7 s hasta ser visible en el borde. Suficiente como respaldo; para resultados en vivo se mantiene R2 (escritura en segundos) |
| 4 | Prueba k6 a pequeña escala en staging | **Aprobada (2026-12-10)** | k6 2.4.0, 10 usuarios virtuales, 600 iteraciones, 1800 solicitudes: 0 % de errores, 1800/1800 comprobaciones; p95 portada 137 ms, manifiesto 212 ms, datos 211 ms (umbrales 800/800/1500 ms) |

Hallazgo adicional: Static Assets sirve por defecto `Cache-Control: max-age=0, must-revalidate`. Se añadió `apps/web/public/_headers`: `/assets/*` queda inmutable por 1 año y `/logos/*` con 1 día (verificado en staging).

