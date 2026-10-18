import { claseEntrada } from './estilos';

interface EntradaMontoProps {
  id: string;
  valor: string;
  onCambio: (valor: string) => void;
  error?: string;
  describedBy?: string;
  placeholder?: string;
}

// Cantidad de dinero: teclado numérico con punto en teléfono y el signo $
// fijo a la izquierda. Solo deja escribir dígitos, punto y coma.
export default function EntradaMonto({ id, valor, onCambio, error, describedBy, placeholder = '0.00' }: EntradaMontoProps) {
  return (
    <div className="relative">
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-stone-400">
        $
      </span>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={valor}
        onChange={(e) => onCambio(e.target.value.replace(/[^\d.,]/g, ''))}
        placeholder={placeholder}
        className={`${claseEntrada(Boolean(error), 'pl-7 pr-3.5')} tabular-nums`}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
      />
    </div>
  );
}
