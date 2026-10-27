import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Loader2, Mic } from 'lucide-react';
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

/** El aviso de error se va solo, con tiempo para leerlo */
const DURACION_AVISO_MS = 10_000;

export default function BotonBusquedaVoz({ onTexto, className = '' }: Props) {
  const { escuchando, instalando, parcial, error, iniciar, detener, limpiarError } = useBusquedaPorVoz(onTexto);
  const visibleError = !escuchando && !instalando && error;

  useEffect(() => {
    if (!visibleError) return undefined;
    const temporizador = window.setTimeout(limpiarError, DURACION_AVISO_MS);
    return () => window.clearTimeout(temporizador);
  }, [visibleError, limpiarError]);

  if (!vozDisponible) return null;

  let aviso: ReactNode = null;
  if (instalando) aviso = 'Instalando el reconocimiento de voz en este equipo…';
  else if (escuchando) {
    aviso = parcial ? (
      <>
        Escuchando: <span className="font-semibold">«{parcial}»</span>
      </>
    ) : (
      'Escuchando… di, por ejemplo, «pastel de chocolate»'
    );
  } else if (visibleError) aviso = visibleError;

  return (
    <>
      <button
        type="button"
        onClick={escuchando ? detener : iniciar}
        disabled={instalando}
        aria-label={escuchando ? 'Dejar de escuchar' : 'Buscar con tu voz'}
        aria-pressed={escuchando}
        title={escuchando ? 'Dejar de escuchar' : 'Buscar con tu voz'}
        className={`${className} flex h-9 w-9 items-center justify-center rounded-full transition-colors disabled:opacity-70 ${
          escuchando ? 'bg-red-600 text-white' : 'text-gray-500 hover:bg-gray-100 hover:text-pier-verde-oscuro'
        }`}
      >
        {escuchando && (
          <span aria-hidden="true" className="absolute inset-0 rounded-full bg-red-500/40 motion-safe:animate-ping" />
        )}
        {instalando ? (
          <Loader2 size={18} aria-hidden="true" className="relative motion-safe:animate-spin" />
        ) : (
          <Mic size={18} aria-hidden="true" className="relative" />
        )}
      </button>
      <div role="status" aria-live="polite" className="pointer-events-none absolute right-0 top-full z-40 mt-2 max-w-[20rem]">
        {aviso && (
          <p
            className={`rounded-xl px-3 py-2 text-[13px] leading-snug shadow-lg ring-1 ${
              visibleError && !escuchando && !instalando ? 'bg-amber-50 text-amber-900 ring-amber-200' : 'bg-white text-gray-800 ring-gray-200'
            }`}
          >
            {aviso}
          </p>
        )}
      </div>
    </>
  );
}
