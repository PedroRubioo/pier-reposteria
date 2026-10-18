import type { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';

interface CampoProps {
  /** id del control que envuelve: la etiqueta apunta a él y el error se llama `${id}-error` */
  id: string;
  etiqueta: string;
  error?: string;
  ayuda?: ReactNode;
  opcional?: boolean;
  contador?: { actual: number; maximo: number };
  className?: string;
  children: ReactNode;
}

// Etiqueta + control + mensaje de error (o de ayuda) justo debajo.
export default function Campo({ id, etiqueta, error, ayuda, opcional, contador, className, children }: CampoProps) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-end justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-stone-700">
          {etiqueta}
          {opcional && <span className="ml-1 text-xs font-normal text-stone-400">(opcional)</span>}
        </label>
        {contador && (
          <span
            aria-hidden="true"
            className={`text-xs tabular-nums ${contador.actual > contador.maximo ? 'font-semibold text-red-700' : 'text-stone-500'}`}
          >
            {contador.actual.toLocaleString('es-MX')}/{contador.maximo.toLocaleString('es-MX')}
          </span>
        )}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-600">
          <AlertCircle size={14} className="mt-px flex-shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : ayuda ? (
        <p id={`${id}-ayuda`} className="mt-1.5 text-xs text-stone-500">
          {ayuda}
        </p>
      ) : null}
    </div>
  );
}
