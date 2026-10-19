import { useId } from 'react';
import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { PRESIONABLE } from '../movimiento/clases';
import { RESORTE } from '../movimiento/tokens';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';

// Lista de opciones de una sola elección en renglones (categorías del
// lateral, orden y atajos de precio). Botones con aria-pressed; el fondo de
// la elegida se desliza a la nueva (layoutId propio de cada grupo), como en
// Segmentado pero en columna o en rejilla, donde una fila no cabría.

export interface OpcionGrupo {
  valor: string;
  texto: string;
  /** A la derecha, en gris: un conteo o un dato corto */
  detalle?: ReactNode;
}

interface Props {
  opciones: readonly OpcionGrupo[];
  valor: string;
  onCambio: (valor: string) => void;
  /** Nombre del grupo para el lector de pantalla */
  etiqueta: string;
  /** Por defecto 1 */
  columnas?: 1 | 2;
  /** compacto: renglones de 36 px (lateral de escritorio, con cursor) · normal: 44 px */
  compacto?: boolean;
}

export function GrupoOpciones({ opciones, valor, onCambio, etiqueta, columnas = 1, compacto = false }: Props) {
  const id = useId();
  const reducido = useMovimientoReducido();

  return (
    <div role="group" aria-label={etiqueta} className={`grid gap-1 ${columnas === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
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
            className={`relative flex w-full min-w-0 items-center justify-between gap-2 rounded-xl px-3 text-left text-[14px] font-semibold ${
              compacto ? 'h-9' : 'h-11'
            } ${activa ? 'text-white' : 'text-gray-700 hover:bg-pier-verde/10 hover:text-gray-900'} ${PRESIONABLE}`}
          >
            {activa && (
              <motion.span
                layoutId={reducido ? undefined : `grupo-${id}`}
                aria-hidden="true"
                className="absolute inset-0 rounded-xl bg-pier-verde"
                transition={RESORTE.ui}
              />
            )}
            <span className="relative min-w-0 truncate">{opcion.texto}</span>
            {opcion.detalle !== undefined && (
              <span className={`relative shrink-0 text-[13px] font-medium tabular-nums ${activa ? 'text-white/85' : 'text-gray-500'}`}>
                {opcion.detalle}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
