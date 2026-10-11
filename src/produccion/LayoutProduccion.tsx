import TransicionPagina from '../components/TransicionPagina';
import EncabezadoProduccion from './EncabezadoProduccion';

// Panel de hornos y decoración (Diseno_Modulo_Comandas.md §5.4): solo ven
// comandas, casi siempre en una tableta o un teléfono de cocina. Sin menú
// lateral fijo: la barra superior se queda pegada arriba y el contenido
// usa todo el ancho hasta max-w-5xl, centrado.
const LayoutProduccion = () => (
  <div className="min-h-screen bg-gray-50">
    <EncabezadoProduccion />
    <main className="mx-auto w-full max-w-5xl px-4 pb-10 pt-5 sm:px-6 sm:pt-6">
      <TransicionPagina />
    </main>
  </div>
);

export default LayoutProduccion;
