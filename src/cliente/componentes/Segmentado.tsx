import { useId } from 'react';
import { motion } from 'motion/react';
import { NumeroAnimado } from '../movimiento/NumeroAnimado';
import { RESORTE } from '../movimiento/tokens';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';

// Pestañas o filtros de una sola elección (botones con aria-pressed). El
// fondo de la opción activa se desliza a la nueva (layoutId único por
// instancia). Si no caben, se desplazan a lo ancho. Los contadores cambian
// con NumeroAnimado.

export interface OpcionSegmentado {
  valor: string;
  texto: string;
  contador?: number;
}

interface Props {
  opciones: OpcionSegmentado[];
  valor: string;
  onCambio: (valor: string) => void;
  /** Nombre del grupo para el lector de pantalla: «Filtrar pedidos» */
  etiqueta: string;
}

export function Segmentado({ opciones, valor, onCambio, etiqueta }: Props) {
  const id = useId();
  const reducido = useMovimientoReducido();

  return (
    <div
      role="group"
      aria-label={etiqueta}
      className="inline-flex max-w-full gap-1 overflow-x-auto overscroll-x-contain rounded-xl bg-white p-1 ring-1 ring-black/5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {opciones.map((opcion) => {
        const activa = opcion.valor === valor;
        return (
          <button
            key={opcion.valor}
            type="button"
            aria-pressed={activa}
            onClick={() => {
              if (!activa) onCambio(opcion.valor);
            }}
            className={`relative inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-[14px] font-semibold transition-colors duration-150 ${
              activa ? 'text-white' : 'text-gray-700 hover:bg-pier-arena hover:text-gray-900'
            }`}
          >
            {activa && (
              <motion.span
                // Con movimiento reducido el fondo aparece en su lugar (sin FLIP)
                layoutId={reducido ? undefined : `segmentado-${id}`}
                aria-hidden="true"
                className="absolute inset-0 rounded-lg bg-pier-verde"
                transition={RESORTE.ui}
              />
            )}
            <span className="relative">{opcion.texto}</span>
            {opcion.contador !== undefined && (
              <NumeroAnimado
                valor={opcion.contador}
                className={`relative text-[13px] font-medium ${activa ? 'text-white/85' : 'text-gray-500'}`}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
