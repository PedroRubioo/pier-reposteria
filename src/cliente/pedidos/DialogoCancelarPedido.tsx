import type { PedidoCliente } from '../api/tipos';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { Dialogo } from '../movimiento/Dialogo';
import { dinero } from '../utilidades/texto';
import { tieneReembolsoVivo } from './grupos';

// Confirmación de «Cancelar pedido» (Diseno_Panel_Cliente.md §4.6), con el
// texto honesto: el dinero no se devuelve solo; se genera una solicitud de
// reembolso que la sucursal revisa (y solo si el pedido se pagó). Antes
// decía «Tu pago se reembolsará automáticamente».

interface Props {
  /** El pedido que se cancela; se conserva mientras el diálogo sale */
  pedido: PedidoCliente | null;
  abierto: boolean;
  cancelando: boolean;
  onCerrar: () => void;
  onConfirmar: () => void;
}

export function DialogoCancelarPedido({ pedido, abierto, cancelando, onCerrar, onConfirmar }: Props) {
  const conReembolso = pedido !== null && pedido.estado_pago === 'pagado' && !tieneReembolsoVivo(pedido);

  return (
    <Dialogo
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={pedido ? `¿Cancelar el pedido #${pedido.numero}?` : 'Cancelar pedido'}
      // Sin pago (o con una solicitud ya viva) no se genera otra: «Cancelar pedido» a secas
      descripcion={
        conReembolso && pedido
          ? `Si cancelas, generamos tu solicitud de reembolso por ${dinero(pedido.total)}; la sucursal la revisa y te avisamos aquí.`
          : undefined
      }
      tamano="sm"
      bloqueado={cancelando}
      pie={
        <>
          <BotonMovimiento variante="secundario" onClick={onCerrar} disabled={cancelando}>
            Volver
          </BotonMovimiento>
          <BotonMovimiento variante="peligro" onClick={onConfirmar} cargando={cancelando}>
            Cancelar pedido
          </BotonMovimiento>
        </>
      }
    />
  );
}
