import { Outlet } from 'react-router-dom';
import EncabezadoPublico from './EncabezadoPublico';
import PieDePaginaPublico from './PieDePaginaPublico';

export default function LayoutPublico() {
  return (
    <div className="min-h-screen flex flex-col">
      <EncabezadoPublico />
      <main className="flex-grow">
        <Outlet />
      </main>
      <PieDePaginaPublico />
    </div>
  );
}
