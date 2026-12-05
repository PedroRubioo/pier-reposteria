import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import Pestanas, { PanelPestana, type OpcionPestana } from '../../components/admin/Pestanas';
import { usePestanaUrl } from '../../components/admin/usePestanaUrl';
import GestionProductos from '../../Empleado/paginas/GestionProductos';
import GestionCategorias from '../../Empleado/paginas/GestionCategorias';
import Existencias from '../../Empleado/componentes/Existencias';
import { useAreaPersonal } from '../../Empleado/turno/turno';

// Productos de los tres paneles (contratos Diseno_Panel_Direccion.md §2 y
// Diseno_Panel_Personal.md §3.5): el catálogo completo en una sola página,
// con la pestaña en ?tab= para poder enlazarla (p. ej.
// /empleado/productos?tab=existencias&filtro=agotados desde Hoy). Las
// pestañas dependen del área de la ruta:
//   empleado            → Existencias · Productos · Categorías (por defecto Existencias)
//   gerencia, dirección → Productos · Existencias · Categorías (por defecto Productos)
// El empleado también crea, edita y desactiva categorías (pedido de la
// clienta, 4-dic-2026); el backend ya se lo permitía.
// Cada pestaña va sin encabezado propio para que la página tenga un solo h1.

type PestanaCatalogo = 'productos' | 'existencias' | 'categorias';

const PESTANAS_EMPLEADO: readonly OpcionPestana<PestanaCatalogo>[] = [
  { valor: 'existencias', etiqueta: 'Existencias' },
  { valor: 'productos', etiqueta: 'Productos' },
  { valor: 'categorias', etiqueta: 'Categorías' },
];

const PESTANAS_SUPERVISION: readonly OpcionPestana<PestanaCatalogo>[] = [
  { valor: 'productos', etiqueta: 'Productos' },
  { valor: 'existencias', etiqueta: 'Existencias' },
  { valor: 'categorias', etiqueta: 'Categorías' },
];

const VALIDAS_EMPLEADO: readonly PestanaCatalogo[] = PESTANAS_EMPLEADO.map((pestana) => pestana.valor);
const VALIDAS_SUPERVISION: readonly PestanaCatalogo[] = PESTANAS_SUPERVISION.map((pestana) => pestana.valor);

const ID_PESTANAS = 'catalogo';

const ProductosDireccion = () => {
  const esEmpleado = useAreaPersonal() === '/empleado';
  const [pestana, setPestana] = usePestanaUrl(
    esEmpleado ? VALIDAS_EMPLEADO : VALIDAS_SUPERVISION,
    esEmpleado ? 'existencias' : 'productos',
  );

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Productos"
        subtitulo={
          esEmpleado
            ? 'Existencias, productos y categorías de la tienda en línea.'
            : 'El catálogo de la tienda en línea: productos, precios, existencias y categorías.'
        }
      />
      <Pestanas
        pestanas={esEmpleado ? PESTANAS_EMPLEADO : PESTANAS_SUPERVISION}
        valor={pestana}
        alCambiar={setPestana}
        etiqueta="Secciones del catálogo"
        idBase={ID_PESTANAS}
      />
      <PanelPestana idBase={ID_PESTANAS} valor={pestana}>
        {pestana === 'existencias' ? (
          <Existencias />
        ) : pestana === 'categorias' ? (
          <GestionCategorias incrustada />
        ) : (
          <GestionProductos incrustada />
        )}
      </PanelPestana>
    </div>
  );
};

export default ProductosDireccion;
