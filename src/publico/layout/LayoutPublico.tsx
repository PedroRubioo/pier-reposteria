import { Outlet } from 'react-router-dom';
import EncabezadoPublico from './EncabezadoPublico';
import PieDePaginaPublico from './PieDePaginaPublico';
import DecoracionTemporada from '../../temas/DecoracionTemporada';

export default function LayoutPublico() {
  return (
    <div className="min-h-screen flex flex-col">
      <DecoracionTemporada />
      <EncabezadoPublico />
      <main className="flex-grow">
        <Outlet />
      </main>
      <PieDePaginaPublico />
    </div>
  );
}
