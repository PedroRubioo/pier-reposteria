import { BloqueRenglones } from './RenglonProducto';
import type { DatosRenglon } from './useDatosInicio';

// «Te podría gustar» (§3.3): la primera página de /sugerencias con el motivo
// que da el servidor en la segunda línea («Porque te gustó Cheesecake
// Fresa», «De los más pedidos»), «Desde» si hay tamaño grande y «Agregar»
// (1 pieza chica). En los lados va solo cuando Promociones y Lo más pedido
// llegaron vacíos (useDatosInicio decide el límite); los renglones entran
// escalonados.

interface Props {
  renglones: readonly DatosRenglon[];
  limite: number;
  cargando: boolean;
  retraso?: number;
}

export function BloqueTePodriaGustar({ renglones, limite, cargando, retraso }: Props) {
  return (
    <BloqueRenglones
      titulo="Te podría gustar"
      renglones={renglones}
      limite={limite}
      cargando={cargando}
      retraso={retraso}
    />
  );
}
