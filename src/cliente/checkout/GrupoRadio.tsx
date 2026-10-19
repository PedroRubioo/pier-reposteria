import { useId, useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { motion } from 'motion/react';
import { CURVA, DURACION, RESORTE, retrasoEscalon } from '../movimiento/tokens';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';

// Grupo de una sola elección (modalidad, sucursal, dirección, día y hora):
// botones con role="radio" dentro de un role="radiogroup" (antes eran
// `div onClick`, sin teclado). Las flechas mueven la elección; solo la
// elegida está en el orden de tabulación. El fondo de la elegida se desliza
// a la nueva (layoutId único por grupo; con movimiento reducido aparece en
// su lugar).

export interface OpcionRadio<T extends string | number> {
  valor: T;
  contenido: ReactNode;
  deshabilitada?: boolean;
  /** Junto al botón y fuera de él (p. ej. el enlace «Cómo llegar») */
  extra?: ReactNode;
}

interface Props<T extends string | number> {
  opciones: OpcionRadio<T>[];
  valor: T | null;
  onCambio: (valor: T) => void;
  /** id del rótulo visible del grupo */
  etiquetadoPor: string;
  /** id del error del grupo (aria-describedby) */
  descritoPor?: string;
  /** Clases del contenedor (grid o flex) */
  className?: string;
  /** Clases del botón según esté elegido o deshabilitado */
  claseOpcion: (elegida: boolean, deshabilitada: boolean) => string;
  /** Clases del fondo deslizante de la elegida (va con absolute inset-0) */
  claseFondo: string;
  /** Entrada escalonada de las opciones (solo las primeras 8) */
  escalonar?: boolean;
}

export function GrupoRadio<T extends string | number>({
  opciones,
  valor,
  onCambio,
  etiquetadoPor,
  descritoPor,
  className,
  claseOpcion,
  claseFondo,
  escalonar = false,
}: Props<T>) {
  const id = useId();
  const reducido = useMovimientoReducido();
  const botones = useRef<(HTMLButtonElement | null)[]>([]);
  const habilitadas = opciones.flatMap((opcion, i) => (opcion.deshabilitada ? [] : [i]));
  const elegida = opciones.findIndex((opcion) => opcion.valor === valor && !opcion.deshabilitada);
  const enfocable = elegida >= 0 ? elegida : habilitadas[0];

  const alTeclear = (evento: KeyboardEvent<HTMLButtonElement>, indice: number) => {
    const posicion = habilitadas.indexOf(indice);
    if (posicion < 0 || habilitadas.length === 0) return;
    let destino: number | undefined;
    if (evento.key === 'ArrowRight' || evento.key === 'ArrowDown') destino = habilitadas[(posicion + 1) % habilitadas.length];
    else if (evento.key === 'ArrowLeft' || evento.key === 'ArrowUp')
      destino = habilitadas[(posicion - 1 + habilitadas.length) % habilitadas.length];
    else if (evento.key === 'Home') destino = habilitadas[0];
    else if (evento.key === 'End') destino = habilitadas[habilitadas.length - 1];
    if (destino === undefined) return;
    evento.preventDefault();
    onCambio(opciones[destino].valor);
    botones.current[destino]?.focus();
  };

  return (
    <div role="radiogroup" aria-labelledby={etiquetadoPor} aria-describedby={descritoPor} className={className}>
      {opciones.map((opcion, i) => {
        const esElegida = i === elegida;
        const deshabilitada = opcion.deshabilitada === true;
        return (
          <div key={opcion.valor} className="relative">
            <motion.button
              ref={(boton) => {
                botones.current[i] = boton;
              }}
              type="button"
              role="radio"
              aria-checked={esElegida}
              disabled={deshabilitada}
              tabIndex={i === enfocable ? 0 : -1}
              onClick={() => {
                if (!esElegida) onCambio(opcion.valor);
              }}
              onKeyDown={(evento) => alTeclear(evento, i)}
              initial={escalonar ? { opacity: 0, y: 6 } : false}
              animate={{ opacity: 1, y: 0 }}
              // motion escribe el transform en línea: la compresión va aquí, no con active:scale
              whileTap={deshabilitada || reducido ? undefined : { scale: 0.97 }}
              transition={{ duration: DURACION.media, ease: CURVA.entrada, delay: escalonar ? retrasoEscalon(i) : 0 }}
              className={`relative w-full ${claseOpcion(esElegida, deshabilitada)}`}
            >
              {esElegida && (
                <motion.span
                  layoutId={reducido ? undefined : `radio-${id}`}
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 ${claseFondo}`}
                  transition={RESORTE.ui}
                />
              )}
              <span className="relative block">{opcion.contenido}</span>
            </motion.button>
            {opcion.extra}
          </div>
        );
      })}
    </div>
  );
}
