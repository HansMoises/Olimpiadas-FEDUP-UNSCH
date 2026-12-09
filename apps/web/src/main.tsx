import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import './index.css';
import { LayoutPublico } from './layouts/LayoutPublico';
import { Inicio } from './pages/Inicio';
import { EnConstruccion } from './pages/EnConstruccion';
import { Programacion } from './pages/Programacion';
import { Resultados } from './pages/Resultados';
import { Medallero } from './pages/Medallero';
import { Clasificacion } from './pages/Clasificacion';

const AppAdmin = lazy(() => import('./pages/admin/AppAdmin'));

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
