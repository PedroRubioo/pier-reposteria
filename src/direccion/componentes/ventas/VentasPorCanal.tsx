import BarrasVentas from './BarrasVentas';
import { entero } from './utilidadesVentas';

export interface CanalVentas {
  /** 'recoger' | 'domicilio' | 'sucursal' */
  canal: string;
  etiqueta: string;
  ventas: number;
  /** Pedidos en línea, o comandas entregadas en el canal sucursal */
  pedidos: number;
}

interface VentasPorCanalProps {
  canales: readonly CanalVentas[];
  /** Un canal por columna desde tableta (tarjeta a lo ancho); si no, uno debajo de otro */
  enColumnas?: boolean;
}

const unidad = (canal: string, n: number): string =>
  canal === 'sucursal' ? (n === 1 ? 'comanda' : 'comandas') : (n === 1 ? 'pedido' : 'pedidos');

// Ventas por canal (contrato §3): en línea para recoger, a domicilio y
// sucursal (comandas entregadas)
const VentasPorCanal = ({ canales, enColumnas = false }: VentasPorCanalProps) => (
  <BarrasVentas
    enColumnas={enColumnas}
    filas={canales.map((c) => ({
      clave: c.canal,
      etiqueta: c.etiqueta,
      ventas: c.ventas,
      detalle: `${entero(c.pedidos)} ${unidad(c.canal, c.pedidos)}`,
    }))}
  />
);

export default VentasPorCanal;
