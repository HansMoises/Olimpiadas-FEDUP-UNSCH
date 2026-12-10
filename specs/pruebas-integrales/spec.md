# Spec — Pruebas integrales: E2E, accesibilidad, seguridad, carga y recuperación (EP-17, Sprint 12)

## E2E (Playwright, RNF/DoD)
- Playwright con el **Microsoft Edge instalado** (`channel: 'msedge'`): sin descargar navegadores.
- **Entorno aislado y reproducible:** D1 local en un directorio propio (`.wrangler/e2e`), recreado en cada corrida con las migraciones y las semillas de catálogo, reglas y demo. Las pruebas nunca tocan staging ni los datos de desarrollo.
- Servidores: API con `wrangler dev` y web con `vite` (proxy), levantados y apagados por Playwright.
- Flujos:
  1. navegación pública (Inicio, Programación, Resultados con sus pestañas, Medallero, Clasificación);
  2. **sin desborde horizontal** a 360, 390, 768 y 1440 px en las páginas públicas y del panel;
  3. menú del panel en celular (☰) y filtrado por permisos del delegado;
  4. ciclo completo: el organizador sortea y programa, el registrador registra, el validador publica y el público ve el marcador;
  5. inscripción: el delegado registra y solicita, y la organización aprueba;
  6. descarga de un reporte PDF y uno Word.

## Accesibilidad (axe-core, WCAG 2.2 AA, RNF-008)
Sin violaciones **críticas ni graves** en las páginas públicas y en las principales del panel.

## Seguridad (RNF-006)
- **Cabeceras** en los estáticos (`_headers`) y en la API (Hono `secureHeaders`):
  - CSP restrictiva (`default-src 'self'`, solo las fuentes de Google y `frame-ancestors 'none'`);
  - HSTS, `nosniff`, `Referrer-Policy` y `Permissions-Policy`.
- Pruebas de API: sin identidad → 401; la cabecera de desarrollo se ignora fuera de `local`; permisos (403) y validación (400).
- La generación de reportes funciona bajo la CSP: se verifica en E2E.

## Carga (k6)
Script `pruebas/carga/publico.js` de **baja escala** contra staging, solo sobre lecturas públicas (estáticos y manifiesto), con un tope de solicitudes que respeta la cuota compartida de la cuenta. Requiere instalar k6, que tiene **autorización pendiente** (instalación global diferida por el solicitante).

## Recuperación (R-08)
- Script de respaldo de D1 (`wrangler d1 export`) a `respaldos/`, que está fuera del repositorio.
- **Restauración probada:** el respaldo de staging se importa en una D1 local aislada y se comparan los conteos de filas.
- Procedimiento documentado, incluido D1 Time Travel (7 días en Free).

## Criterios de aceptación
- CA1: Los flujos E2E pasan en Edge.
- CA2: axe sin violaciones críticas ni graves.
- CA3: Las cabeceras de seguridad están presentes en staging y los reportes se generan con la CSP activa.
- CA4: Respaldo y restauración verificados con conteos iguales.
- CA5: Script k6 listo, con la autorización para ejecutarlo indicada.
