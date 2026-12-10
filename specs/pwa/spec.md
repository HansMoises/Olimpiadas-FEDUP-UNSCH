# Spec — PWA, modo degradado, actualización adaptativa, imágenes y monitoreo (EP-14/EP-16, Sprint 10)

## Objetivo
Que el sitio público siga sirviendo aunque falle la red, la API o D1 (RNF-004). Que consulte lo justo para cuidar la cuota compartida de la cuenta (RNF-002, doc 30 §4). Que cumpla las metas de rendimiento (RNF-001). Y que los organizadores vean el consumo de cuotas y el estado de la publicación (RF-035).

## 1. Actualización adaptativa (doc 30 §4)
- **Un solo almacén** de la instantánea para toda la página, con una sola consulta al manifiesto aunque varios componentes la usen.
- **Intervalos:**
  - 30 s si hay encuentros **en curso** o que empiezan dentro de 2 h (o empezaron hace menos de 3 h);
  - 2 min en el resto de los casos;
  - pausa con la pestaña oculta y consulta inmediata al volver.
- **Errores:** espera exponencial con *jitter* (de 30 s a 10 min).
- **Indicador:** «Actualizado hace X», botón «Actualizar» y aviso «Sin conexión: se muestran los últimos datos descargados» (HU-001 CA2/CA3).

## 2. Modo degradado y PWA
- La última instantánea se guarda en `localStorage` y se muestra **al instante** al abrir el sitio, antes de consultar la red. Sin red, el sitio sigue mostrándola con el aviso.
- **Service worker** propio (sin dependencias):
  - la navegación pública es *network-first* con respaldo del *shell* en caché;
  - `/assets/*`, `/logos/*` e `/img/*` son *cache-first* (inmutables o de larga duración);
  - `manifest.json` es *network-first* con respaldo;
  - `datos.vN.json` es *cache-first* (inmutable).
- **Nunca** se interceptan `/admin` ni `/api/v1/admin`: deben pasar por Cloudflare Access.
- **Manifiesto web** (nombre, colores guindo y dorado, íconos 192/512 y *maskable*): el sitio se puede instalar en el celular.

## 3. Imágenes y rendimiento
- Imágenes con `width`/`height` (CLS), `loading="lazy"` y `decoding="async"` fuera de la primera pantalla.
- `fetchpriority="high"` para la imagen principal (LCP).
- Precarga de la fuente o la imagen principal.
- El panel y las librerías de reportes siguen fuera del paquete público.

## 4. Monitoreo operativo (RF-035)
- `GET /admin/operacion` (`panel.ver`), con:
  - **estado de la publicación**: versión, antigüedad, tamaño y número de encuentros;
  - **actividad del día** (hora de Lima): pendientes de validación, eventos de auditoría y reportes emitidos;
  - **consumo de cuotas de la cuenta (UTC)**: solicitudes de Workers y filas leídas y escritas en D1, con los umbrales del 50, 75 y 90 % de los límites Free (doc 35).
- El consumo de cuotas se consulta en la API de analíticas de Cloudflare solo si existe el secreto `CF_ANALYTICS_TOKEN`, un token de **solo lectura** (Account Analytics: Read). Sin él, el panel lo indica y muestra el procedimiento manual (dashboard → Workers & Pages → Analytics). Crear el token requiere autorización del solicitante.
- Página «Operación» del panel con semáforos (verde < 50 %, ámbar 50–90 %, rojo ≥ 90 %).

## Criterios de aceptación
- CA1: Con varios componentes usando la instantánea se hace una sola consulta por ciclo.
- CA2: Con encuentros en curso el intervalo es de 30 s; sin actividad, de 2 min; ante errores crece hasta 10 min.
- CA3: Sin red se muestran los datos guardados con el aviso; al volver la red, se actualizan.
- CA4: El service worker no intercepta `/admin` ni `/api/v1/admin`; en desarrollo no se registra.
- CA5: El manifiesto web y los íconos son válidos; `sw.js` se sirve sin caché.
- CA6: `/admin/operacion` calcula porcentajes y niveles; sin token devuelve `cuotas: null` con el motivo.

## Trazabilidad
EP-14/EP-16 · RNF-001/002/004/005 · RF-035 · HU-001 · doc 30 §4 · doc 35.
