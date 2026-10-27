import { useEffect } from 'react';
import { Mic } from 'lucide-react';
import { useBusquedaPorVoz, vozDisponible } from '../hooks/useBusquedaPorVoz';

// Micrófono para buscar con la voz (sensor: micrófono del dispositivo).
// Va dentro de un buscador con position: relative; el botón se coloca con
// `className` y el globo de «Escuchando…» sale debajo, alineado a la derecha.
// Si el navegador no reconoce voz, no se pinta nada.

interface Props {
  /** Recibe la frase reconocida ya limpia («pastel de chocolate») */
  onTexto: (texto: string) => void;
  /** Posición del botón dentro del buscador (p. ej. "absolute right-1 top-1/2 -translate-y-1/2") */
  className?: string;
}

export default function BotonBusquedaVoz({ onTexto, className = '' }: Props) {
  const { escuchando, parcial, error, iniciar, detener, limpiarError } = useBusquedaPorVoz(onTexto);
  const visibleError = !escuchando && error;

  // El aviso de error se va solo a los 6 s
  useEffect(() => {
    if (!visibleError) return undefined;
    const temporizador = window.setTimeout(limpiarError, 6000);
    return () => window.clearTimeout(temporizador);
  }, [visibleError, limpiarError]);

  if (!vozDisponible) return null;

  return (
    <>
      <button
        type="button"
        onClick={escuchando ? detener : iniciar}
        aria-label={escuchando ? 'Dejar de escuchar' : 'Buscar con tu voz'}
        aria-pressed={escuchando}
        title={escuchando ? 'Dejar de escuchar' : 'Buscar con tu voz'}
        className={`${className} flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
          escuchando ? 'bg-red-600 text-white' : 'text-gray-500 hover:bg-gray-100 hover:text-pier-verde-oscuro'
        }`}
      >
        {escuchando && (
          <span aria-hidden="true" className="absolute inset-0 rounded-full bg-red-500/40 motion-safe:animate-ping" />
        )}
        <Mic size={18} aria-hidden="true" className="relative" />
      </button>
      <div role="status" aria-live="polite" className="pointer-events-none absolute right-0 top-full z-40 mt-2 max-w-[18rem]">
        {(escuchando || visibleError) && (
          <p
            className={`rounded-xl px-3 py-2 text-[13px] leading-snug shadow-lg ring-1 ${
              escuchando ? 'bg-white text-gray-800 ring-gray-200' : 'bg-amber-50 text-amber-900 ring-amber-200'
            }`}
          >
            {escuchando ? (
              parcial ? (
                <>
                  Escuchando: <span className="font-semibold">«{parcial}»</span>
                </>
              ) : (
                'Escuchando… di, por ejemplo, «pastel de chocolate»'
              )
            ) : (
              error
            )}
          </p>
        )}
      </div>
    </>
  );
}
