import { Route, Routes } from 'react-router';
import { LayoutAdmin } from '../../layouts/LayoutAdmin';
import { EnConstruccion } from '../EnConstruccion';
import { Catalogo } from './Catalogo';
import { ClasificacionAdmin } from './ClasificacionAdmin';
import { Escuelas } from './Escuelas';
import { Individuales } from './Individuales';
import { Panel } from './Panel';
import { ProgramacionAdmin } from './ProgramacionAdmin';
import { ResultadosAdmin } from './ResultadosAdmin';
import { Validacion } from './Validacion';
import { Reportes } from './Reportes';
import { Operacion } from './Operacion';
import { Usuarios } from './Usuarios';
import { Deportistas } from './Deportistas';
import { Inscripciones } from './Inscripciones';

/** Panel administrativo: se carga en un fragmento aparte para que el sitio público no lo descargue. */
export default function AppAdmin() {
  return (
    <Routes>
      <Route element={<LayoutAdmin />}>
        <Route index element={<Panel />} />
        <Route path="escuelas" element={<Escuelas />} />
        <Route path="catalogo" element={<Catalogo />} />
        <Route path="programacion" element={<ProgramacionAdmin />} />
        <Route path="resultados" element={<ResultadosAdmin />} />
        <Route path="individuales" element={<Individuales />} />
        <Route path="validacion" element={<Validacion />} />
        <Route path="clasificacion" element={<ClasificacionAdmin />} />
        <Route path="reportes" element={<Reportes />} />
        <Route path="operacion" element={<Operacion />} />
        <Route path="usuarios" element={<Usuarios />} />
        <Route path="deportistas" element={<Deportistas />} />
        <Route path="inscripciones" element={<Inscripciones />} />
        <Route path="*" element={<EnConstruccion titulo="Módulo en construcción" />} />
      </Route>
    </Routes>
  );
}
