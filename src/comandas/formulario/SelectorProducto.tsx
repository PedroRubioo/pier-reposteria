import { useMemo, useState } from 'react';
import { Check, PackageSearch, Plus, Search } from 'lucide-react';
import type { ProductoCatalogo } from '../tipos';
import { moneda } from '../utilidades';
import Miniatura from './Miniatura';
import Modal from './Modal';
import { BOTON_PRIMARIO, claseEntrada } from './estilos';
import { normalizar } from './formato';

interface SelectorProductoProps {
  productos: ProductoCatalogo[];
  /** Cuántos renglones de cada producto ya lleva la comanda */
  conteo: ReadonlyMap<number, number>;
  /** false cuando la comanda llegó al máximo de renglones */
  puedeAgregar: boolean;
  onElegir: (producto: ProductoCatalogo) => void;
  onCerrar: () => void;
}

interface Grupo {
  categoria: string;
  productos: ProductoCatalogo[];
}

const precioTexto = (p: ProductoCatalogo): string =>
  p.precio_grande !== null ? `Chico ${moneda(p.precio_chico)} · Grande ${moneda(p.precio_grande)}` : moneda(p.precio_chico);

// Buscador del catálogo para agregar productos a la comanda. Se queda
// abierto para agregar varios seguidos (útil en mesas de postres).
export default function SelectorProducto({ productos, conteo, puedeAgregar, onElegir, onCerrar }: SelectorProductoProps) {
  const [busqueda, setBusqueda] = useState('');
  // Con teclado físico se escribe de inmediato; en pantalla táctil no se
  // abre el teclado sin pedirlo (taparía la mitad de la lista)
  const [punteroFino] = useState(() => window.matchMedia?.('(pointer: fine)').matches ?? false);

  const grupos = useMemo<Grupo[]>(() => {
    const terminos = normalizar(busqueda).split(/\s+/).filter(Boolean);
    const porCategoria = new Map<string, ProductoCatalogo[]>();
    for (const p of productos) {
      const texto = normalizar(`${p.nombre} ${p.categoria}`);
      if (!terminos.every((t) => texto.includes(t))) continue;
      const lista = porCategoria.get(p.categoria);
      if (lista) lista.push(p);
      else porCategoria.set(p.categoria, [p]);
    }
    return Array.from(porCategoria, ([categoria, lista]) => ({ categoria, productos: lista }));
  }, [productos, busqueda]);

  return (
    <Modal
      titulo="Agregar producto del catálogo"
      descripcion="Toca un producto para agregarlo. Puedes agregar varios antes de cerrar."
      icono={<PackageSearch size={20} aria-hidden="true" />}
      ancho="lg"
      onCerrar={onCerrar}
      pie={
        <button type="button" onClick={onCerrar} className={`${BOTON_PRIMARIO} min-h-[2.75rem]`}>
          <Check size={16} aria-hidden="true" /> Listo
        </button>
      }
    >
      <div className="relative mb-4">
        <label htmlFor="buscar-producto" className="sr-only">
          Buscar producto por nombre o categoría
        </label>
        <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          id="buscar-producto"
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre o categoría…"
          autoComplete="off"
          data-autofocus={punteroFino ? '' : undefined}
          className={claseEntrada(false, 'pl-10 pr-3.5')}
        />
      </div>

      {!puedeAgregar && (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
          La comanda ya tiene 30 renglones, el máximo. Quita alguno para agregar otro.
        </p>
      )}

      {productos.length === 0 ? (
        <p className="py-10 text-center text-sm text-gray-500">No hay productos activos en el catálogo.</p>
      ) : grupos.length === 0 ? (
        <div className="py-10 text-center">
          <PackageSearch size={36} className="mx-auto mb-2 text-gray-300" aria-hidden="true" />
          <p className="text-sm font-medium text-gray-600">No encontramos «{busqueda.trim()}»</p>
          <p className="mt-1 text-xs text-gray-400">Prueba con otra palabra del nombre o de la categoría.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {grupos.map((g) => (
            <section key={g.categoria} aria-label={g.categoria}>
              <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-gray-400">{g.categoria}</h3>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {g.productos.map((p) => {
                  const veces = conteo.get(p.id) ?? 0;
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => onElegir(p)}
                        disabled={!puedeAgregar}
                        className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors presionable disabled:cursor-not-allowed disabled:opacity-50 ${
                          veces > 0
                            ? 'border-pier-verde/40 bg-pier-verde/5'
                            : 'border-gray-200 hover:border-pier-verde/40 hover:bg-pier-arena/50'
                        }`}
                      >
                        <Miniatura url={p.imagen_url} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-gray-800">{p.nombre}</span>
                          <span className="block truncate text-xs tabular-nums text-gray-500">{precioTexto(p)}</span>
                        </span>
                        {veces > 0 ? (
                          <span className="flex-shrink-0 rounded-full bg-pier-verde px-2 py-0.5 text-[11px] font-bold text-white">
                            {veces} en la comanda
                          </span>
                        ) : (
                          <Plus size={18} className="flex-shrink-0 text-gray-400" aria-hidden="true" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Modal>
  );
}
