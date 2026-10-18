import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { claseEntrada } from './estilos';

interface SelectorProps {
  id: string;
  valor: string;
  onCambio: (valor: string) => void;
  error?: string;
  describedBy?: string;
  children: ReactNode;
}

// <select> nativo (en tableta abre el selector del sistema) con la misma
// apariencia que los demás campos.
export default function Selector({ id, valor, onCambio, error, describedBy, children }: SelectorProps) {
  return (
    <div className="relative">
      <select
        id={id}
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
        className={`${claseEntrada(Boolean(error), 'pl-3.5 pr-10')} min-h-[2.75rem] cursor-pointer appearance-none`}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
      >
        {children}
      </select>
      <ChevronDown
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400"
      />
    </div>
  );
}
