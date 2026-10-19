import { BloqueRenglones } from './RenglonProducto';
import type { DatosRenglon } from './useDatosInicio';

// «Tus favoritos» (§3.3), desde 1280 px en la derecha: hasta 3 renglones (4
// desde 1536) con la categoría; si un favorito está agotado, «Avísame» en
// lugar de «Agregar». «Ver todos» lleva a Favoritos. Sin favoritos no se pinta.

interface Props {
  renglones: readonly DatosRenglon[];
  limite: number;
  cargando: boolean;
  retraso?: number;
}

export function BloqueFavoritos({ renglones, limite, cargando, retraso }: Props) {
  return (
    <BloqueRenglones
      titulo="Tus favoritos"
      accion={{ texto: 'Ver todos', a: '/cliente/favoritos' }}
      renglones={renglones}
      limite={limite}
      cargando={cargando}
      retraso={retraso}
    />
  );
}
