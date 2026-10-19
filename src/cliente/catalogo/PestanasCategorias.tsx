import { useEffect, useId, useRef } from 'react';
import { motion } from 'motion/react';
import { PRESIONABLE } from '../movimiento/clases';
import { RESORTE } from '../movimiento/tokens';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';
import type { OpcionGrupo } from './GrupoOpciones';

// Pestañas de categorías del teléfono y la tableta (§4.2): desplazables a lo
// ancho, de 44 px de alto, con un subrayado que se desliza a la elegida
// (layoutId). Al elegir una que quedó a medias, la fila se recorre lo justo
// para mostrarla (solo a lo ancho: la página no se mueve).

interface Props {
  opciones: readonly OpcionGrupo[];
  valor: string;
  onCambio: (valor: string) => void;
}

export function PestanasCategorias({ opciones, valor, onCambio }: Props) {
  const id = useId();
  const reducido = useMovimientoReducido();
  const fila = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const contenedor = fila.current;
    const activa = contenedor?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!contenedor || !activa) return;
    const izquierda = activa.offsetLeft - 16;
    const derecha = activa.offsetLeft + activa.offsetWidth + 16 - contenedor.clientWidth;
    const destino = contenedor.scrollLeft > izquierda ? izquierda : contenedor.scrollLeft < derecha ? derecha : null;
    if (destino !== null) contenedor.scrollTo({ left: Math.max(0, destino), behavior: reducido ? 'auto' : 'smooth' });
  }, [valor, opciones.length, reducido]);

  return (
    <div
      ref={fila}
      role="group"
      aria-label="Categorías"
      className="relative -mx-4 flex gap-1 overflow-x-auto overscroll-x-contain px-4 [scrollbar-width:none] sm:-mx-6 sm:px-6 [&::-webkit-scrollbar]:hidden"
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
            className={`relative h-11 shrink-0 whitespace-nowrap rounded-lg px-3 text-[14px] font-semibold ${
              activa ? 'text-pier-verde-oscuro' : 'text-gray-600 hover:text-gray-900'
            } ${PRESIONABLE}`}
          >
            {opcion.texto}
            {activa && (
              <motion.span
                layoutId={reducido ? undefined : `pestana-${id}`}
                aria-hidden="true"
                className="absolute inset-x-3 bottom-1 h-[3px] rounded-full bg-pier-verde"
                transition={RESORTE.ui}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
