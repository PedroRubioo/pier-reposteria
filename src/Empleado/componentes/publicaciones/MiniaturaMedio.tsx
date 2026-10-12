import { useState } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, Film, ImageIcon, Loader2, RotateCcw, X } from 'lucide-react';
import { urlConAncho } from '../../../cliente/feed/api';
import type { MedioCompositor } from './useCompositor';

interface MiniaturaMedioProps {
  medio: MedioCompositor;
  posicion: number;
  total: number;
  onMover: (paso: -1 | 1) => void;
  onQuitar: () => void;
  onReintentar: () => void;
  /** Mientras se publica, el orden y los archivos ya no cambian */
  bloqueado: boolean;
}

const BASE_BOTON =
  'flex h-8 w-8 items-center justify-center rounded-lg bg-white/95 shadow-sm ring-1 ring-black/5 transition-colors ' +
  'hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 presionable';

const BOTON = `${BASE_BOTON} text-gray-700 hover:text-gray-900`;
const BOTON_QUITAR = `${BASE_BOTON} text-gray-700 hover:text-red-600`;

/** Qué está pasando con el archivo, en palabras */
const leyenda = (medio: MedioCompositor): string => {
  switch (medio.estado) {
    case 'en_cola':
      return 'En espera';
    case 'subiendo':
      return medio.progreso === null ? 'Subiendo…' : `Subiendo ${medio.progreso}%`;
    case 'procesando':
      return 'Procesando…';
    case 'error':
      return 'No se subió';
    default:
      return '';
  }
};

// Un medio del compositor: vista previa, número de orden, avance de la
// subida y botones para moverlo, quitarlo o reintentar. Los controles
// están siempre a la vista (en pantalla táctil no hay "pasar el cursor").
const MiniaturaMedio = ({ medio, posicion, total, onMover, onQuitar, onReintentar, bloqueado }: MiniaturaMedioProps) => {
  // Algunas fotos (HEIC en Chrome) no se pueden mostrar antes de subirlas:
  // se ve un ícono hasta que llega la versión de Cloudinary
  const [vistaFallida, setVistaFallida] = useState<string | null>(null);
  const etiqueta = `${medio.tipo === 'imagen' ? 'la foto' : 'el video'} ${posicion}`;
  const enCurso = medio.estado === 'en_cola' || medio.estado === 'subiendo' || medio.estado === 'procesando';

  return (
    <li data-medio={medio.id} className="relative aspect-square min-w-0 overflow-hidden rounded-xl bg-pier-arena ring-1 ring-black/5">
      {medio.tipo === 'imagen' ? (
        vistaFallida === medio.vista ? (
          <div className="flex h-full w-full items-center justify-center text-pier-verde-oscuro/50">
            <ImageIcon size={28} aria-hidden="true" />
            <span className="sr-only">
              Foto {posicion} de {total}
            </span>
          </div>
        ) : (
          <img
            src={urlConAncho(medio.vista, 480)}
            alt={`Foto ${posicion} de ${total}`}
            onError={() => setVistaFallida(medio.vista)}
            className="h-full w-full object-cover"
          />
        )
      ) : (
        <video
          src={medio.vista}
          poster={medio.poster ?? undefined}
          muted
          playsInline
          preload="metadata"
          aria-label={`Video ${posicion} de ${total}`}
          className="h-full w-full bg-black object-cover"
        />
      )}

      <span className="absolute left-1.5 top-1.5 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-bold text-white">
        {medio.tipo === 'video' && <Film size={11} aria-hidden="true" />}
        {posicion}
      </span>

      {enCurso && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/45 px-3 pb-8 text-white">
          <Loader2 size={22} className="animate-spin" aria-hidden="true" />
          <p className="text-center text-xs font-semibold">{leyenda(medio)}</p>
          {medio.progreso !== null && (
            <div
              role="progressbar"
              aria-label={`Subida de ${etiqueta}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={medio.progreso}
              className="h-1.5 w-full max-w-[7rem] overflow-hidden rounded-full bg-white/30"
            >
              <div
                className="h-full rounded-full bg-white transition-[width] duration-200 motion-reduce:transition-none"
                style={{ width: `${medio.progreso}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* El motivo completo se lee debajo de la cuadrícula; aquí solo la marca y el reintento */}
      {medio.estado === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-red-950/70 px-2 pb-9 text-center text-white">
          <AlertTriangle size={20} aria-hidden="true" />
          <p className="text-xs font-semibold">{leyenda(medio)}</p>
          <button
            type="button"
            onClick={onReintentar}
            aria-label={`Volver a subir ${etiqueta}`}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-white px-2.5 text-xs font-semibold text-red-700 presionable"
          >
            <RotateCcw size={13} aria-hidden="true" /> Reintentar
          </button>
        </div>
      )}

      <div className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-between gap-1">
        <button
          type="button"
          data-accion="antes"
          onClick={() => onMover(-1)}
          disabled={bloqueado || posicion === 1}
          aria-label={`Mover ${etiqueta} un lugar antes`}
          className={BOTON}
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          data-accion="quitar"
          onClick={onQuitar}
          disabled={bloqueado}
          aria-label={enCurso ? `Cancelar la subida y quitar ${etiqueta}` : `Quitar ${etiqueta}`}
          className={BOTON_QUITAR}
        >
          <X size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          data-accion="despues"
          onClick={() => onMover(1)}
          disabled={bloqueado || posicion === total}
          aria-label={`Mover ${etiqueta} un lugar después`}
          className={BOTON}
        >
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </li>
  );
};

export default MiniaturaMedio;
