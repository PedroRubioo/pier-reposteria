import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Aparecer } from '../movimiento/Aparecer';
import { PRESIONABLE, TITULO_PAGINA } from '../movimiento/clases';

// Encabezado de cada página del cliente (Diseno_Panel_Cliente.md §1.3): el
// h1 sobre el fondo arena y una línea con datos reales de la propia
// respuesta («3 productos · $780»). Reemplaza la banda verde con degradado,
// el cuadrito de ícono y el subtítulo de plantilla. Es el ÚNICO h1 de la
// página (el logo del encabezado ya no lo es).

interface Props {
  titulo: string;
  /** Línea de datos reales: «2 en curso · el último, el 18 oct.» */
  detalle?: ReactNode;
  /** Botones a la derecha (abajo en teléfono) */
  acciones?: ReactNode;
  /** Enlace de regreso arriba del título: «← Productos» */
  volver?: { texto: string; a: string };
}

export function EncabezadoPagina({ titulo, detalle, acciones, volver }: Props) {
  return (
    <header className="mb-6 sm:mb-8">
      {volver && (
        <Link
          to={volver.a}
          className={`-ml-2 mb-2 inline-flex h-11 items-center gap-1.5 rounded-xl px-2 text-[14px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {volver.texto}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <Aparecer alMontar>
            <h1 className={TITULO_PAGINA}>{titulo}</h1>
          </Aparecer>
          {detalle !== undefined && detalle !== null && detalle !== '' && (
            <Aparecer alMontar retraso={0.06}>
              <div className="mt-1.5 text-[15px] text-gray-600">{detalle}</div>
            </Aparecer>
          )}
        </div>
        {acciones && <div className="flex flex-wrap items-center gap-2">{acciones}</div>}
      </div>
    </header>
  );
}
