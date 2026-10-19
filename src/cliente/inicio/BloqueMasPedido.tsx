import { BloqueRenglones } from './RenglonProducto';
import type { DatosRenglon } from './useDatosInicio';

// «Lo más pedido esta semana» (§3.3), desde 1280 px en la derecha: 4-5
// renglones con la categoría en la segunda línea. Sin numerar: el endpoint
// los ordena por reseñas, no por ventas. Los agotados ya vienen fuera; con
// los datos de hoy casi siempre llega vacío y entonces no se pinta.

interface Props {
  renglones: readonly DatosRenglon[];
  limite: number;
  cargando: boolean;
  retraso?: number;
}

export function BloqueMasPedido({ renglones, limite, cargando, retraso }: Props) {
  return (
    <BloqueRenglones
      titulo="Lo más pedido esta semana"
      renglones={renglones}
      limite={limite}
      cargando={cargando}
      retraso={retraso}
    />
  );
}
