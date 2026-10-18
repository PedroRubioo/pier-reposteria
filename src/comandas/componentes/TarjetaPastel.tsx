import { Quote } from 'lucide-react';
import type { ItemPastel } from '../tipos';
import { moneda } from '../utilidades';

interface TarjetaPastelProps {
  pastel: ItemPastel;
  /** Posición entre los pasteles de la comanda (como en el diff: "Pastel 1 · Sabor") */
  numero: number;
  verDinero: boolean;
}

const BloqueTexto = ({ titulo, texto }: { titulo: string; texto: string }) => (
  <div className="mt-3">
    <p className="text-xs font-semibold text-stone-500">{titulo}</p>
    <p className="mt-0.5 whitespace-pre-wrap text-sm text-stone-800 [overflow-wrap:anywhere]">{texto}</p>
  </div>
);

/** Un pastel personalizado con todos sus campos; la leyenda va destacada */
const TarjetaPastel = ({ pastel: p, numero, verDinero }: TarjetaPastelProps) => {
  const datos: Array<[string, string | null]> = [
    ['Sabor', p.sabor],
    ['Tamaño', p.tamano],
    ['Forma', p.forma],
    ['Pisos', p.num_pisos === 1 ? '1 piso' : `${p.num_pisos} pisos`],
    ['Decoración', p.decoracion],
    ['Pared o fondo', p.color_fondo],
  ];

  return (
    <article className="rounded-2xl border border-stone-100 bg-stone-50/70 p-4">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">Pastel {numero}</p>
          <h4 className="text-lg font-bold text-stone-800 [overflow-wrap:anywhere]">{p.nombre}</h4>
        </div>
        <span className="shrink-0 rounded-full bg-white px-3 py-1 text-sm font-bold tabular-nums text-stone-700 ring-1 ring-inset ring-stone-200">
          <span className="sr-only">Cantidad: </span>× {p.cantidad}
        </span>
      </header>

      {p.leyenda && (
        <div className="mt-3 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50 px-4 py-3">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700">
            <Quote size={13} aria-hidden="true" /> Leyenda · escribir tal cual
          </p>
          <p className="mt-1 whitespace-pre-wrap text-xl font-bold leading-snug text-stone-900 [overflow-wrap:anywhere]">
            {p.leyenda}
          </p>
        </div>
      )}

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
        {datos.map(([etiqueta, valor]) => (
          <div key={etiqueta} className="min-w-0">
            <dt className="text-xs text-stone-500">{etiqueta}</dt>
            <dd className={valor ? 'font-semibold text-stone-800 [overflow-wrap:anywhere]' : 'text-stone-400'}>
              {valor ?? 'Sin especificar'}
            </dd>
          </div>
        ))}
      </dl>

      {p.descripcion && <BloqueTexto titulo="Descripción" texto={p.descripcion} />}
      {p.insumos && <BloqueTexto titulo="Insumos" texto={p.insumos} />}

      {/* Sin precio (producción lo recibe en null) no queda un pie vacío */}
      {verDinero && p.precio_unitario !== null && p.subtotal !== null && (
        <footer className="mt-3 flex flex-wrap justify-between gap-2 border-t border-stone-200/70 pt-3 text-sm text-stone-600">
          <span className="tabular-nums">{moneda(p.precio_unitario)} c/u</span>
          <span className="font-semibold tabular-nums text-stone-800">Subtotal {moneda(p.subtotal)}</span>
        </footer>
      )}
    </article>
  );
};

export default TarjetaPastel;
