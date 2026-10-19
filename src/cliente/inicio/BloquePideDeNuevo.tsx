import { BloqueRenglones } from './RenglonProducto';
import type { DatosRenglon } from './useDatosInicio';

// «Pide de nuevo» (§3.3): lo último que compró, de lo más reciente a lo más
// viejo, con «Lo pediste el 12 oct.», el precio ACTUAL del tamaño que pidió
// (grande si lo pidió grande y todavía existe; si no, chico) y «Agregar» con
// ese tamaño. Los productos que ya no existen, inactivos o agotados ya vienen
// fuera (useDatosInicio). Sin compras no se pinta.

interface Props {
  renglones: readonly DatosRenglon[];
  limite: number;
  cargando: boolean;
  retraso?: number;
}

export function BloquePideDeNuevo({ renglones, limite, cargando, retraso }: Props) {
  return (
    <BloqueRenglones
      titulo="Pide de nuevo"
      renglones={renglones}
      limite={limite}
      cargando={cargando}
      retraso={retraso}
    />
  );
}
