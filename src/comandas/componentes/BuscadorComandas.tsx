import { useId } from 'react';
import { LoaderCircle, Search, X } from 'lucide-react';

interface BuscadorComandasProps {
  valor: string;
  onCambiar: (valor: string) => void;
  /** Enter: buscar ya, sin esperar */
  onAplicar: () => void;
  onLimpiar: () => void;
  buscando: boolean;
}

/** Buscador por folio (con o sin "#") o por nombre del cliente */
const BuscadorComandas = ({ valor, onCambiar, onAplicar, onLimpiar, buscando }: BuscadorComandasProps) => {
  const id = useId();
  return (
    <form
      role="search"
      className="relative w-full lg:w-80"
      onSubmit={(evento) => {
        evento.preventDefault();
        onAplicar();
      }}
    >
      <label htmlFor={id} className="sr-only">
        Buscar comandas por folio o por cliente
      </label>
      <Search
        size={17}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
        aria-hidden="true"
      />
      <input
        id={id}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        maxLength={80}
        value={valor}
        onChange={(evento) => onCambiar(evento.target.value)}
        placeholder="Buscar por folio o cliente"
        className="min-h-[44px] w-full rounded-xl border border-gray-200 bg-white pl-10 pr-11 text-sm shadow-sm focus:border-pier-verde focus:outline-none focus:ring-1 focus:ring-pier-verde"
      />
      <div className="absolute right-1.5 top-1/2 -translate-y-1/2">
        {buscando ? (
          <span className="flex h-9 w-9 items-center justify-center text-gray-400">
            <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
            <span className="sr-only">Buscando…</span>
          </span>
        ) : valor !== '' ? (
          <button
            type="button"
            onClick={onLimpiar}
            aria-label="Limpiar búsqueda"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
          >
            <X size={16} aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </form>
  );
};

export default BuscadorComandas;
