import EncabezadoPublico from './EncabezadoPublico';
import PieDePaginaPublico from './PieDePaginaPublico';
import DecoracionTemporada from '../../temas/DecoracionTemporada';
import TransicionPagina from '../../components/TransicionPagina';

export default function LayoutPublico() {
  return (
    <div className="min-h-screen flex flex-col">
      <DecoracionTemporada />
      <EncabezadoPublico />
      <main className="flex-grow">
        <TransicionPagina />
      </main>
      <PieDePaginaPublico />
    </div>
  );
}
