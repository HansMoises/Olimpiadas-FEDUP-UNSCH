import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import './index.css';
import { LayoutPublico } from './layouts/LayoutPublico';
import { LayoutAdmin } from './layouts/LayoutAdmin';
import { Inicio } from './pages/Inicio';
import { EnConstruccion } from './pages/EnConstruccion';
import { Panel } from './pages/admin/Panel';
import { Escuelas } from './pages/admin/Escuelas';
import { Catalogo } from './pages/admin/Catalogo';
import { ProgramacionAdmin } from './pages/admin/ProgramacionAdmin';
import { Programacion } from './pages/Programacion';
import { Resultados } from './pages/Resultados';
import { ResultadosAdmin } from './pages/admin/ResultadosAdmin';
import { Individuales } from './pages/admin/Individuales';
import { Validacion } from './pages/admin/Validacion';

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
          <Route path="clasificacion" element={<EnConstruccion titulo="Clasificación general" />} />
          <Route path="medallero" element={<EnConstruccion titulo="Medallero" />} />
          <Route path="*" element={<EnConstruccion titulo="Página no encontrada" />} />
        </Route>
        <Route path="admin" element={<LayoutAdmin />}>
          <Route index element={<Panel />} />
          <Route path="escuelas" element={<Escuelas />} />
          <Route path="catalogo" element={<Catalogo />} />
          <Route path="programacion" element={<ProgramacionAdmin />} />
          <Route path="resultados" element={<ResultadosAdmin />} />
          <Route path="individuales" element={<Individuales />} />
          <Route path="validacion" element={<Validacion />} />
          <Route path="*" element={<EnConstruccion titulo="Módulo en construcción" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
