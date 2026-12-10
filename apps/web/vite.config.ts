import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // En local, /api se redirige al Worker de `wrangler dev` (solo el panel admin lo usa).
    // API_DESTINO permite apuntar a la API aislada de las pruebas E2E (Sprint 12).
    proxy: { '/api': process.env['API_DESTINO'] ?? 'http://127.0.0.1:8787' },
  },
});
