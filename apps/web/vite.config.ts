import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // En local, /api se redirige al Worker de `wrangler dev` (solo el panel admin lo usa).
    proxy: { '/api': 'http://localhost:8787' },
  },
});
