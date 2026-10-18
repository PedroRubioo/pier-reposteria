import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CircleAlert, CircleCheck, Info, TriangleAlert, X, type LucideIcon } from 'lucide-react';

export type TonoAviso = 'info' | 'exito' | 'aviso' | 'error';

// Un solo estilo para avisos en la página y toasts (contrato §1): positivo
// oliva, aviso ámbar, peligro rojo; info en neutro.
const ESTILOS: Record<TonoAviso, { caja: string; icono: LucideIcon }> = {
  info: { caja: 'border-stone-200 bg-white text-stone-700', icono: Info },
  exito: { caja: 'border-oliva-200 bg-oliva-50 text-oliva-800', icono: CircleCheck },
  aviso: { caja: 'border-amber-200 bg-amber-50 text-amber-800', icono: TriangleAlert },
  error: { caja: 'border-red-200 bg-red-50 text-red-700', icono: CircleAlert },
};

interface AvisoProps {
  tono?: TonoAviso;
  /** Primera línea en negritas */
  titulo?: string;
  children?: ReactNode;
  /** Botón o enlace a la derecha (p. ej. Reintentar) */
  accion?: ReactNode;
  /** Muestra la X para cerrarlo */
  alCerrar?: () => void;
  /** Toast: fijo abajo a la derecha (en teléfono, de lado a lado), por encima del contenido */
  flotante?: boolean;
  /** Llama a alCerrar tras estos milisegundos, contados desde que se monta (para reiniciarlo, cambia su key) */
  autoCerrarMs?: number;
  className?: string;
}

const Aviso = ({
  tono = 'info',
  titulo,
  children,
  accion,
  alCerrar,
  flotante = false,
  autoCerrarMs,
  className = '',
}: AvisoProps) => {
  const refCerrar = useRef(alCerrar);
  useEffect(() => {
    refCerrar.current = alCerrar;
  });

  useEffect(() => {
    if (!autoCerrarMs) return;
    const temporizador = window.setTimeout(() => refCerrar.current?.(), autoCerrarMs);
    return () => window.clearTimeout(temporizador);
  }, [autoCerrarMs]);

  const { caja, icono: Icono } = ESTILOS[tono];
  const posicion = flotante ? 'fixed inset-x-4 bottom-4 z-[70] shadow-lg sm:inset-x-auto sm:right-6 sm:w-96' : '';

  const aviso = (
    <div
      role={tono === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${caja} ${posicion} ${className}`}
    >
      <Icono size={18} className="mt-px flex-shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {titulo && <p className="font-semibold">{titulo}</p>}
        {children && <div className={titulo ? 'mt-0.5' : ''}>{children}</div>}
      </div>
      {accion && <div className="flex-shrink-0">{accion}</div>}
      {alCerrar && (
        <button
          type="button"
          onClick={alCerrar}
          aria-label="Cerrar aviso"
          className="-m-1 inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md opacity-70 transition-opacity hover:opacity-100"
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );

  // El toast va al body: así ningún contenedor con transform lo desplaza
  return flotante ? createPortal(aviso, document.body) : aviso;
};

export default Aviso;
