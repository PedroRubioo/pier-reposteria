import { pesos, porcentaje } from './utilidadesVentas';

export interface FilaBarra {
  clave: string;
  etiqueta: string;
  ventas: number;
  /** Texto gris antes del porcentaje (p. ej. "12 pedidos" o "8 unidades") */
  detalle: string;
}

interface BarrasVentasProps {
  filas: readonly FilaBarra[];
  /** Una fila por columna desde tableta (tarjeta a lo ancho); si no, una debajo de otra */
  enColumnas?: boolean;
}

// Reparto de las ventas (canales, categorías): barras horizontales finas en
// oliva sobre un riel gris, nunca una dona (contrato §1). La cifra y el
// porcentaje van en texto, así el color no es el único portador del dato.
const BarrasVentas = ({ filas, enColumnas = false }: BarrasVentasProps) => {
  const total = filas.reduce((suma, f) => suma + Math.max(f.ventas, 0), 0);

  return (
    <ul className={enColumnas ? 'grid gap-x-8 gap-y-5 sm:grid-cols-3' : 'space-y-4'}>
      {filas.map((f) => {
        const parte = total > 0 ? (Math.max(f.ventas, 0) / total) * 100 : 0;
        return (
          <li key={f.clave}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 break-words text-stone-700">{f.etiqueta}</span>
              <span className="whitespace-nowrap font-semibold tabular-nums text-stone-900">{pesos(f.ventas)}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-stone-100" aria-hidden="true">
              <div className="h-full rounded-full bg-oliva-600" style={{ width: `${parte}%` }} />
            </div>
            <p className="mt-1 text-xs text-stone-500">
              {f.detalle} · {porcentaje(parte)} de las ventas
            </p>
          </li>
        );
      })}
    </ul>
  );
};

export default BarrasVentas;
