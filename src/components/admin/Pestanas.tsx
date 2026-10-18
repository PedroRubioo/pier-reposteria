import { useRef, type KeyboardEvent, type ReactNode } from 'react';

export interface OpcionPestana<T extends string> {
  valor: T;
  etiqueta: string;
  /** Conteo discreto junto a la etiqueta (p. ej. mensajes sin leer); con 0 no se pinta */
  contador?: number;
}

interface PestanasProps<T extends string> {
  pestanas: readonly OpcionPestana<T>[];
  valor: T;
  alCambiar: (valor: T) => void;
  /** Nombre del grupo para lectores de pantalla (p. ej. "Secciones de atención a clientes") */
  etiqueta: string;
  /** Prefijo de ids que enlaza cada pestaña con su PanelPestana (el mismo en ambos) */
  idBase: string;
}

const idPestana = (idBase: string, valor: string) => `${idBase}-pestana-${valor}`;
const idPanel = (idBase: string, valor: string) => `${idBase}-panel-${valor}`;

// Pestañas del panel (contrato §1): subrayado fino en el acento del panel,
// flechas izquierda/derecha, Inicio y Fin para moverse con el teclado.
// Se combinan con usePestanaUrl cuando la pestaña debe vivir en ?tab=.
function Pestanas<T extends string>({ pestanas, valor, alCambiar, etiqueta, idBase }: PestanasProps<T>) {
  const botones = useRef<(HTMLButtonElement | null)[]>([]);

  const mover = (evento: KeyboardEvent<HTMLDivElement>) => {
    const actual = pestanas.findIndex((pestana) => pestana.valor === valor);
    let siguiente = -1;
    if (evento.key === 'ArrowRight') siguiente = (actual + 1) % pestanas.length;
    else if (evento.key === 'ArrowLeft') siguiente = (actual - 1 + pestanas.length) % pestanas.length;
    else if (evento.key === 'Home') siguiente = 0;
    else if (evento.key === 'End') siguiente = pestanas.length - 1;
    if (siguiente < 0) return;
    evento.preventDefault();
    alCambiar(pestanas[siguiente].valor);
    botones.current[siguiente]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={etiqueta}
      onKeyDown={mover}
      className="flex gap-6 overflow-x-auto shadow-[inset_0_-1px_0_0_theme(colors.stone.200)]"
    >
      {pestanas.map((pestana, indice) => {
        const activa = pestana.valor === valor;
        return (
          <button
            key={pestana.valor}
            ref={(boton) => { botones.current[indice] = boton; }}
            type="button"
            role="tab"
            id={idPestana(idBase, pestana.valor)}
            aria-selected={activa}
            aria-controls={idPanel(idBase, pestana.valor)}
            tabIndex={activa ? 0 : -1}
            onClick={() => alCambiar(pestana.valor)}
            className={`inline-flex h-10 flex-shrink-0 items-center gap-2 border-b-2 px-0.5 text-sm font-medium transition-colors ${
              activa
                ? 'border-acento text-stone-900'
                : 'border-transparent text-stone-500 hover:border-stone-300 hover:text-stone-800'
            }`}
          >
            {pestana.etiqueta}
            {pestana.contador !== undefined && pestana.contador > 0 && (
              <span className="rounded-md bg-stone-100 px-1.5 text-xs font-medium tabular-nums text-stone-600">
                {pestana.contador}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

interface PanelPestanaProps {
  /** El mismo idBase de las Pestanas */
  idBase: string;
  /** La pestaña que muestra este panel */
  valor: string;
  children: ReactNode;
  className?: string;
}

/** Contenido de la pestaña activa, enlazado a su pestaña para lectores de pantalla */
export function PanelPestana({ idBase, valor, children, className }: PanelPestanaProps) {
  return (
    <div role="tabpanel" id={idPanel(idBase, valor)} aria-labelledby={idPestana(idBase, valor)} className={className}>
      {children}
    </div>
  );
}

export default Pestanas;
