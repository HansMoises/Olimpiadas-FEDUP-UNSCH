import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import { z } from 'zod';
import './index.css';

// CSP sin 'unsafe-eval' (Sprint 12): Zod no intenta compilar validadores con Function().
z.config({ jitless: true });
import { LayoutPublico } from './layouts/LayoutPublico';
import { Inicio } from './pages/Inicio';
import { EnConstruccion } from './pages/EnConstruccion';
import { Programacion } from './pages/Programacion';
import { Resultados } from './pages/Resultados';
import { Medallero } from './pages/Medallero';
import { Clasificacion } from './pages/Clasificacion';

const AppAdmin = lazy(() => import('./pages/admin/AppAdmin'));

// PWA (Sprint 10): solo en producción, para no interferir con Vite en desarrollo.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Sin service worker el sitio funciona igual; solo pierde el modo sin conexión.
    });
  });
}

const raiz = document.getElementById('root');
if (!raiz) throw new Error('No se encontró #root');

createRoot(raiz).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<LayoutPublico />}>
          <Route index element={<Inicio />} />
          <Route path="programacion" element={<Programacion />} />
          <Route path="resultados" element={<Resultados />} />
          <Route path="clasificacion" element={<Clasificacion />} />
          <Route path="medallero" element={<Medallero />} />
          <Route path="*" element={<EnConstruccion titulo="Página no encontrada" />} />
        </Route>
        <Route
          path="admin/*"
          element={
            <Suspense fallback={<p className="p-8 text-sm text-grafito/70">Cargando panel…</p>}>
              <AppAdmin />
            </Suspense>
          }
        />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
