import type { DetalleConMontos } from '../tipos';
import { aNumero, moneda } from '../utilidades';

const Fila = ({ etiqueta, valor, fuerte = false }: { etiqueta: string; valor: string; fuerte?: boolean }) => (
  <div className={`flex items-baseline justify-between gap-3 ${fuerte ? 'border-t border-stone-100 pt-2 text-base font-bold text-stone-800' : 'text-stone-600'}`}>
    <dt>{etiqueta}</dt>
    <dd className="tabular-nums">{valor}</dd>
  </div>
);

/** Subtotal, descuento, total, anticipo y saldo (solo para quien captura, el único que recibe montos) */
const ResumenCobro = ({ comanda: c }: { comanda: DetalleConMontos }) => {
  const saldo = aNumero(c.saldo);
  const descuento = aNumero(c.descuento);

  return (
    <div>
      <dl className="space-y-2 text-sm">
        <Fila etiqueta="Subtotal" valor={moneda(c.subtotal)} />
        <Fila etiqueta="Descuento" valor={descuento > 0 ? `− ${moneda(descuento)}` : moneda(0)} />
        <Fila etiqueta="Total" valor={moneda(c.total)} fuerte />
        <Fila etiqueta="Anticipo" valor={moneda(c.anticipo)} />
      </dl>
      <div
        className={`mt-4 rounded-xl p-4 ring-1 ring-inset ${
          saldo > 0 ? 'bg-amber-50 text-amber-900 ring-amber-200' : 'bg-oliva-50 text-oliva-800 ring-oliva-200'
        }`}
      >
        <p className="text-xs font-semibold uppercase tracking-wider">
          {c.estado === 'entregada' ? 'Saldo que quedaba al entregar' : 'Saldo a pagar al recoger'}
        </p>
        <p className="text-2xl font-bold tabular-nums">{moneda(saldo)}</p>
        {saldo === 0 && <p className="text-xs">Quedó pagada por completo con el anticipo.</p>}
      </div>
      {c.estado === 'entregada' && c.saldo_cobrado !== null && (
        <p className="mt-3 text-sm text-stone-600">
          Al entregar se cobraron <span className="font-semibold tabular-nums text-stone-800">{moneda(c.saldo_cobrado)}</span>.
        </p>
      )}
    </div>
  );
};

export default ResumenCobro;
