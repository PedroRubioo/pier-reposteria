import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import Pestanas, { PanelPestana, type OpcionPestana } from '../../components/admin/Pestanas';
import { usePestanaUrl } from '../../components/admin/usePestanaUrl';
import GestionProductos from '../../Empleado/paginas/GestionProductos';
import GestionCategorias from '../../Empleado/paginas/GestionCategorias';

// Dirección › Catálogo › Productos (contrato Diseno_Panel_Direccion.md §2):
// el catálogo completo en una sola página, con la pestaña en ?tab= para
// poder enlazarla (p. ej. /direccion/productos?tab=categorias). Las dos
// pestañas son las mismas pantallas que usan empleado y gerencia, sin su
// encabezado propio para que la página tenga un solo h1.

type PestanaCatalogo = 'productos' | 'categorias';

const PESTANAS: readonly OpcionPestana<PestanaCatalogo>[] = [
  { valor: 'productos', etiqueta: 'Productos' },
  { valor: 'categorias', etiqueta: 'Categorías' },
];

const VALIDAS: readonly PestanaCatalogo[] = PESTANAS.map((pestana) => pestana.valor);

const ID_PESTANAS = 'catalogo';

const ProductosDireccion = () => {
  const [pestana, setPestana] = usePestanaUrl(VALIDAS, 'productos');

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Productos"
        subtitulo="El catálogo de la tienda en línea: productos, precios, existencias y categorías."
      />
      <Pestanas
        pestanas={PESTANAS}
        valor={pestana}
        alCambiar={setPestana}
        etiqueta="Secciones del catálogo"
        idBase={ID_PESTANAS}
      />
      <PanelPestana idBase={ID_PESTANAS} valor={pestana}>
        {pestana === 'productos' ? <GestionProductos incrustada /> : <GestionCategorias incrustada />}
      </PanelPestana>
    </div>
  );
};

export default ProductosDireccion;
