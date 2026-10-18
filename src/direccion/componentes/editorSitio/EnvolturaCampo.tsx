import type { ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';

// Marco de cada campo del formulario: etiqueta, contador de caracteres,
// ayuda y error (del backend o de la revisión inmediata). Los ids de ayuda,
// contador y error salen de `id` (ver describir() en formulario.ts) para que
// el control los anuncie con aria-describedby.

interface PropsEnvolturaCampo {
  /** id del control principal */
  id: string;
  etiqueta: string;
  /** La etiqueta solo la oyen los lectores de pantalla (p. ej. "Valor 3" en una lista de textos) */
  etiquetaOculta?: boolean;
  opcional?: boolean;
  ayuda?: string;
  error?: string | null;
  contador?: { actual: number; max: number };
  children: ReactNode;
}

export function MensajeError({ id, texto }: { id?: string; texto: string }) {
  return (
    <p id={id} className="mt-1 flex items-start gap-1 text-xs font-medium text-red-600">
      <CircleAlert size={14} aria-hidden="true" className="mt-px shrink-0" />
      <span>{texto}</span>
    </p>
  );
}

export default function EnvolturaCampo({
  id,
  etiqueta,
  etiquetaOculta = false,
  opcional = false,
  ayuda,
  error,
  contador,
  children,
}: PropsEnvolturaCampo) {
  const excedido = contador !== undefined && contador.actual > contador.max;
  const textoContador = contador && (
    <span
      id={`${id}-contador`}
      className={`shrink-0 text-xs tabular-nums ${excedido ? 'font-semibold text-red-600' : 'text-stone-400'}`}
    >
      {contador.actual}/{contador.max}
      <span className="sr-only"> caracteres</span>
    </span>
  );

  return (
    <div>
      {etiquetaOculta ? (
        <label htmlFor={id} className="sr-only">
          {etiqueta}
        </label>
      ) : (
        <div className="mb-1 flex items-baseline justify-between gap-2">
          <label htmlFor={id} className="text-sm font-medium text-stone-700">
            {etiqueta}
            {opcional && <span className="ml-1 text-xs font-normal text-stone-400">(opcional)</span>}
          </label>
          {textoContador}
        </div>
      )}
      {children}
      {etiquetaOculta && textoContador && <div className="mt-0.5 flex justify-end">{textoContador}</div>}
      {ayuda && (
        <p id={`${id}-ayuda`} className="mt-1 text-xs text-stone-500">
          {ayuda}
        </p>
      )}
      {error && <MensajeError id={`${id}-error`} texto={error} />}
    </div>
  );
}
