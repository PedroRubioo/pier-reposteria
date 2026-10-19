import EncabezadoCliente from './EncabezadoCliente';
import PieDePaginaCliente from './PieDePaginaCliente';
import DecoracionTemporada from '../../temas/DecoracionTemporada';
import { ContenidoSitioProvider } from '../../sitio/ContenidoSitioProvider';
import { ProveedorAvisos } from '../componentes/Avisos';
import { TransicionCliente } from '../movimiento/TransicionCliente';

// Armazón del área cliente (Diseno_Panel_Cliente.md §4.1). App.tsx no
// cambia: los proveedores se montan aquí.
// - ContenidoSitioProvider: /api/contenido una vez por sesión (sucursales,
//   horarios, teléfono y la descripción del pie); fuera del editor del sitio
//   su enviarAlPadre no hace nada.
// - ProveedorAvisos: un solo sistema de avisos para todas las páginas.
// - Fondo arena común: las páginas no ponen fondo propio ni pt-24; el
//   <main> lleva pt-20 (la altura del encabezado) y cada página py-6 sm:py-8.
// - TransicionCliente en lugar de TransicionPagina (que siguen usando
//   público, repartidor y producción).
const LayoutCliente = () => (
  <ContenidoSitioProvider>
    <ProveedorAvisos>
      <div className="flex min-h-screen flex-col bg-pier-arena">
        <DecoracionTemporada />
        <EncabezadoCliente />
        <main className="flex-1 pt-20">
          <TransicionCliente />
        </main>
        <PieDePaginaCliente />
      </div>
    </ProveedorAvisos>
  </ContenidoSitioProvider>
);

export default LayoutCliente;
