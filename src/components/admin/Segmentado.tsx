import { useRef, type KeyboardEvent } from 'react';

export interface OpcionSegmentado<T extends string> {
  valor: T;
  etiqueta: string;
}

interface SegmentadoProps<T extends string> {
  opciones: readonly OpcionSegmentado<T>[];
  valor: T;
  alCambiar: (valor: T) => void;
  /** Nombre del control para lectores de pantalla (p. ej. "Periodo") */
  etiqueta: string;
  /** Deshabilita todo el control (p. ej. mientras carga) */
  deshabilitado?: boolean;
}

// Selector de una opción entre pocas (Mes · Trimestre · Año), contrato §1.
// Mismo alto que Boton (h-9); la opción elegida en el tono suave del acento.
// Teclado de grupo de radio: flechas para cambiar, Tab entra y sale.
function Segmentado<T extends string>({ opciones, valor, alCambiar, etiqueta, deshabilitado = false }: SegmentadoProps<T>) {
  const botones = useRef<(HTMLButtonElement | null)[]>([]);

  const mover = (evento: KeyboardEvent<HTMLDivElement>) => {
    if (deshabilitado) return;
    const actual = opciones.findIndex((opcion) => opcion.valor === valor);
    let siguiente = -1;
    if (evento.key === 'ArrowRight' || evento.key === 'ArrowDown') siguiente = (actual + 1) % opciones.length;
    else if (evento.key === 'ArrowLeft' || evento.key === 'ArrowUp') siguiente = (actual - 1 + opciones.length) % opciones.length;
    if (siguiente < 0) return;
    evento.preventDefault();
    alCambiar(opciones[siguiente].valor);
    botones.current[siguiente]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={etiqueta}
      aria-disabled={deshabilitado || undefined}
      onKeyDown={mover}
      className="inline-flex h-9 items-center rounded-lg border border-stone-300 bg-white p-0.5"
    >
      {opciones.map((opcion, indice) => {
        const elegida = opcion.valor === valor;
        return (
          <button
            key={opcion.valor}
            ref={(boton) => { botones.current[indice] = boton; }}
            type="button"
            role="radio"
            aria-checked={elegida}
            tabIndex={elegida ? 0 : -1}
            disabled={deshabilitado}
            onClick={() => alCambiar(opcion.valor)}
            className={`h-full rounded-md px-3 text-sm font-medium transition-colors disabled:opacity-50 ${
              elegida ? 'bg-acento/10 text-acento' : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
            }`}
          >
            {opcion.etiqueta}
          </button>
        );
      })}
    </div>
  );
}

export default Segmentado;
