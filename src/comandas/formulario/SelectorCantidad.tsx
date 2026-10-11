import { Minus, Plus } from 'lucide-react';
import { claseEntrada } from './estilos';

interface SelectorCantidadProps {
  id: string;
  valor: string;
  min: number;
  max: number;
  onCambio: (valor: string) => void;
  error?: string;
  describedBy?: string;
}

const BOTON_PASO =
  'flex min-h-[2.75rem] w-11 flex-shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 ' +
  'shadow-sm transition-colors hover:bg-gray-50 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-40 presionable';

// Cantidad con botones − y + grandes (cómodos en tableta) y el número
// editable en medio.
export default function SelectorCantidad({ id, valor, min, max, onCambio, error, describedBy }: SelectorCantidadProps) {
  const n = /^\d+$/.test(valor) ? Number(valor) : null;
  const cambiar = (delta: number) => {
    const base = n ?? min - delta;
    onCambio(String(Math.min(max, Math.max(min, base + delta))));
  };

  return (
    <div className="flex max-w-[13rem] items-stretch gap-1.5">
      <button
        type="button"
        onClick={() => cambiar(-1)}
        disabled={n !== null && n <= min}
        aria-label="Uno menos"
        aria-controls={id}
        className={BOTON_PASO}
      >
        <Minus size={18} aria-hidden="true" />
      </button>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={valor}
        onChange={(e) => onCambio(e.target.value.replace(/\D/g, '').slice(0, String(max).length))}
        className={`${claseEntrada(Boolean(error), 'px-2')} min-w-0 text-center font-semibold tabular-nums`}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
      />
      <button
        type="button"
        onClick={() => cambiar(1)}
        disabled={n !== null && n >= max}
        aria-label="Uno más"
        aria-controls={id}
        className={BOTON_PASO}
      >
        <Plus size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
