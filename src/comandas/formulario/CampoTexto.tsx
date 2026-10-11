import type { ReactNode } from 'react';
import Campo from './Campo';
import { claseEntrada, describir } from './estilos';

interface CampoTextoProps {
  id: string;
  etiqueta: string;
  valor: string;
  onCambio: (valor: string) => void;
  error?: string;
  ayuda?: ReactNode;
  opcional?: boolean;
  /** Largo máximo (también limita lo que se puede escribir) */
  maximo?: number;
  /** Muestra "actual/máximo" junto a la etiqueta */
  contador?: boolean;
  multilinea?: boolean;
  filas?: number;
  placeholder?: string;
  tipo?: 'text' | 'tel' | 'date' | 'time';
  inputMode?: 'text' | 'tel' | 'numeric' | 'decimal';
  min?: string;
  max?: string;
  className?: string;
}

// Campo de texto con etiqueta, contador, ayuda y error ya conectados por
// aria-describedby / aria-invalid.
export default function CampoTexto({
  id,
  etiqueta,
  valor,
  onCambio,
  error,
  ayuda,
  opcional,
  maximo,
  contador,
  multilinea,
  filas = 3,
  placeholder,
  tipo = 'text',
  inputMode,
  min,
  max,
  className,
}: CampoTextoProps) {
  const describedBy = describir(id, error, Boolean(ayuda));
  const clase = claseEntrada(Boolean(error));
  const esFechaHora = tipo === 'date' || tipo === 'time';

  return (
    <Campo
      id={id}
      etiqueta={etiqueta}
      error={error}
      ayuda={ayuda}
      opcional={opcional}
      contador={contador && maximo !== undefined ? { actual: valor.length, maximo } : undefined}
      className={className}
    >
      {multilinea ? (
        <textarea
          id={id}
          value={valor}
          onChange={(e) => onCambio(e.target.value)}
          rows={filas}
          maxLength={maximo}
          placeholder={placeholder}
          className={`${clase} resize-y leading-relaxed`}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
        />
      ) : (
        <input
          id={id}
          type={tipo}
          inputMode={inputMode}
          value={valor}
          onChange={(e) => onCambio(e.target.value)}
          maxLength={esFechaHora ? undefined : maximo}
          min={min}
          max={max}
          step={tipo === 'time' ? 60 : undefined}
          autoComplete="off"
          placeholder={placeholder}
          className={`${clase} ${esFechaHora ? 'min-h-[2.75rem]' : ''}`}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
        />
      )}
    </Campo>
  );
}
