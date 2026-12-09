import { CalendarDays, Home, Medal, Radio, Trophy, type LucideIcon } from 'lucide-react';

export interface ItemNav {
  ruta: string;
  etiqueta: string;
  icono: LucideIcon;
}

export const NAV_PUBLICA: readonly ItemNav[] = [
  { ruta: '/', etiqueta: 'Inicio', icono: Home },
  { ruta: '/resultados', etiqueta: 'En vivo', icono: Radio },
  { ruta: '/programacion', etiqueta: 'Programación', icono: CalendarDays },
  { ruta: '/clasificacion', etiqueta: 'Clasificación', icono: Trophy },
  { ruta: '/medallero', etiqueta: 'Medallero', icono: Medal },
];
