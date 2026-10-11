import { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { ImagenComanda } from '../tipos';
import { useDialogo } from './useDialogo';

interface VisorImagenesProps {
  imagenes: ImagenComanda[];
  indice: number;
  folio: number;
  onCambiar: (indice: number) => void;
  onCerrar: () => void;
}

const DESLIZAMIENTO_MINIMO = 50;

/** Visor a pantalla completa: Escape cierra, flechas (o deslizar) cambian de imagen */
const VisorImagenes = ({ imagenes, indice, folio, onCambiar, onCerrar }: VisorImagenesProps) => {
  const dialogo = useRef<HTMLDivElement>(null);
  const inicioToque = useRef<number | null>(null);
  const total = imagenes.length;
  const imagen = imagenes[Math.min(Math.max(indice, 0), total - 1)];

  const anterior = useCallback(() => onCambiar((indice - 1 + total) % total), [indice, total, onCambiar]);
  const siguiente = useCallback(() => onCambiar((indice + 1) % total), [indice, total, onCambiar]);

  useDialogo(dialogo, { onCerrar });

  useEffect(() => {
    if (total < 2) return;
    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key === 'ArrowLeft') {
        evento.preventDefault();
        anterior();
      } else if (evento.key === 'ArrowRight') {
        evento.preventDefault();
        siguiente();
      }
    };
    document.addEventListener('keydown', alTeclear);
    return () => document.removeEventListener('keydown', alTeclear);
  }, [anterior, siguiente, total]);

  if (!imagen) return null;

  return createPortal(
    <div
      ref={dialogo}
      role="dialog"
      aria-modal="true"
      aria-label={`Imágenes de referencia de la comanda #${folio}`}
      tabIndex={-1}
      className="fixed inset-0 z-[60] flex flex-col bg-black/90 anim-velo focus:outline-none"
      onTouchStart={(evento) => {
        inicioToque.current = evento.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(evento) => {
        const inicio = inicioToque.current;
        inicioToque.current = null;
        const fin = evento.changedTouches[0]?.clientX;
        if (inicio === null || fin === undefined || total < 2) return;
        const distancia = fin - inicio;
        if (distancia > DESLIZAMIENTO_MINIMO) anterior();
        else if (distancia < -DESLIZAMIENTO_MINIMO) siguiente();
      }}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-white">
        <p className="text-sm font-semibold" aria-live="polite">
          Imagen {indice + 1} de {total}
        </p>
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar visor"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
        >
          <X size={24} aria-hidden="true" />
        </button>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-6 sm:px-20"
        onClick={(evento) => {
          if (evento.target === evento.currentTarget) onCerrar();
        }}
      >
        <img
          key={imagen.url}
          src={imagen.url}
          alt={`Imagen de referencia ${indice + 1} de ${total}`}
          draggable={false}
          className="max-h-full max-w-full select-none rounded-lg object-contain anim-aparicion"
        />
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={anterior}
              aria-label="Imagen anterior"
              className="absolute left-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30 sm:left-4 sm:h-14 sm:w-14"
            >
              <ChevronLeft size={28} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={siguiente}
              aria-label="Imagen siguiente"
              className="absolute right-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30 sm:right-4 sm:h-14 sm:w-14"
            >
              <ChevronRight size={28} aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
};

export default VisorImagenes;
