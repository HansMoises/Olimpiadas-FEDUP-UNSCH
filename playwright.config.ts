import { defineConfig } from '@playwright/test';

/**
 * E2E del Sprint 12. Usa el Microsoft Edge instalado (sin descargar navegadores) y un entorno aislado:
 * API en :8788 con D1/R2 propias (.wrangler/e2e) y web en :5174 con proxy hacia esa API.
 * Un solo worker: las pruebas comparten la base y la PC de desarrollo tiene poca memoria.
 */
export default defineConfig({
  testDir: 'pruebas/e2e',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:5174',
    // Local: el Edge instalado (sin descargas). CI: Chromium de Playwright (PW_CANAL=chromium).
    ...(process.env['PW_CANAL'] === 'chromium' ? {} : { channel: 'msedge' }),
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  // Con STAGING_URL (06-staging) no se levantan servidores locales.
  webServer: process.env['STAGING_URL']
    ? []
    : [
        {
          command: 'node pruebas/e2e/levantar-api.mjs',
          url: 'http://127.0.0.1:8788/api/v1/health',
          timeout: 240_000,
          reuseExistingServer: false,
        },
        {
          command: 'npx vite --port 5174 --strictPort --host 127.0.0.1',
          cwd: 'apps/web',
          env: { API_DESTINO: 'http://127.0.0.1:8788' },
          url: 'http://127.0.0.1:5174',
          timeout: 120_000,
          reuseExistingServer: false,
        },
        {
          // Build de producción (sin atajos de desarrollo) para probar la CSP real de _headers (05-csp).
          command: 'npm run build && npx vite preview --port 5175 --strictPort --host 127.0.0.1',
          cwd: 'apps/web',
          env: { API_DESTINO: 'http://127.0.0.1:8788' },
          url: 'http://127.0.0.1:5175',
          timeout: 180_000,
          reuseExistingServer: false,
        },
      ],
});
