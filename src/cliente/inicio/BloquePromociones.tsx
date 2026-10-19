import { Esqueleto } from '../componentes/Esqueleto';
import { ElementoAnimado, ListaAnimada } from '../movimiento/ListaAnimada';
import { TARJETA } from '../movimiento/clases';
import { BloqueLado } from './BloqueLado';
import { TarjetaProductoCompacta } from './TarjetaProductoCompacta';
import type { DatosRenglon } from './useDatosInicio';

// «Promociones de hoy» en los lados (§3.3; en teléfono son una pestaña de
// «Para hoy»): tarjetas compactas con la foto, «−N %», el precio con
// descuento y el anterior tachado, cuándo termina y «Agregar». Desde 1800 px
// van en rejilla de 2 columnas. Las primeras 4 entran escalonadas y, si una
// promoción termina entre refrescos, sale con su animación. Vacío o con
// error no se pinta.

interface Props {
  renglones: readonly DatosRenglon[];
  /** Cuántas pinta con este ancho; 0 = el bloque no va aquí */
  limite: number;
  cargando: boolean;
  /** Desde 1800 px: dos columnas */
  rejilla: boolean;
  retraso?: number;
}

const CLASE_LISTA = { una: 'space-y-3', dos: 'grid grid-cols-2 gap-3' } as const;

/** La silueta de las tarjetas compactas mientras cargan */
export function EsqueletoPromociones({ cantidad, rejilla }: { cantidad: number; rejilla: boolean }) {
  return (
    <div aria-hidden="true" className={rejilla ? CLASE_LISTA.dos : CLASE_LISTA.una}>
      {Array.from({ length: cantidad }, (_, i) => (
        <div key={i} className={`overflow-hidden ${TARJETA}`}>
          <Esqueleto className="aspect-[4/3] w-full !rounded-none" />
          <div className="space-y-2 p-3">
            <Esqueleto className="h-3.5 w-4/5" />
            <Esqueleto className="h-3 w-1/2" />
            <div className="flex items-end justify-between gap-2 pt-1">
              <Esqueleto className="h-4 w-16" />
              <Esqueleto className="h-11 w-11 !rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function BloquePromociones({ renglones, limite, cargando, rejilla, retraso }: Props) {
  if (limite <= 0) return null;
  if (cargando) {
    return (
      <BloqueLado titulo="Promociones de hoy" retraso={retraso}>
        <EsqueletoPromociones cantidad={rejilla ? 2 : 1} rejilla={rejilla} />
      </BloqueLado>
    );
  }
  const visibles = renglones.slice(0, limite);
  if (visibles.length === 0) return null;
  // Con una sola promoción, la rejilla dejaría media columna vacía
  const enRejilla = rejilla && visibles.length > 1;
  return (
    <BloqueLado titulo="Promociones de hoy" retraso={retraso}>
      <ListaAnimada como="ul" className={enRejilla ? CLASE_LISTA.dos : CLASE_LISTA.una}>
        {visibles.map((renglon, i) => (
          <ElementoAnimado key={renglon.id} indice={i}>
            <TarjetaProductoCompacta renglon={renglon} />
          </ElementoAnimado>
        ))}
      </ListaAnimada>
    </BloqueLado>
  );
}
