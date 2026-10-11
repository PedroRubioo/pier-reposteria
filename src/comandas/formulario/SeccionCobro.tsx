import { moneda } from '../utilidades';
import Campo from './Campo';
import EntradaMonto from './EntradaMonto';
import { describir } from './estilos';
import { formatoPct } from './formato';
import { textoMonto } from './modelo';
import type { Totales } from './modelo';

interface SeccionCobroProps {
  totales: Totales;
  pct: number;
  descuento: string;
  anticipo: string;
  errorDescuento?: string;
  errorAnticipo?: string;
  onCambio: (campo: 'descuento' | 'anticipo', valor: string) => void;
}

const FILA = 'flex items-baseline justify-between gap-3';

// Descuento y anticipo, con subtotal, total y saldo calculados en vivo. El
// botón "<pct> %" pone exactamente el anticipo mínimo.
export default function SeccionCobro({ totales, pct, descuento, anticipo, errorDescuento, errorAnticipo, onCambio }: SeccionCobroProps) {
  const minimo = moneda(totales.minimo / 100);
  const pctTexto = formatoPct(pct);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <div className="space-y-4">
        <Campo id="campo-descuento" etiqueta="Descuento" opcional error={errorDescuento} ayuda="Se resta del subtotal">
          <EntradaMonto
            id="campo-descuento"
            valor={descuento}
            onCambio={(v) => onCambio('descuento', v)}
            error={errorDescuento}
            describedBy={describir('campo-descuento', errorDescuento, true)}
          />
        </Campo>

        <Campo id="campo-anticipo" etiqueta="Anticipo" error={errorAnticipo} ayuda={`Mínimo ${minimo} (${pctTexto} % del total)`}>
          <div className="flex gap-2">
            <div className="min-w-0 flex-1">
              <EntradaMonto
                id="campo-anticipo"
                valor={anticipo}
                onCambio={(v) => onCambio('anticipo', v)}
                error={errorAnticipo}
                describedBy={describir('campo-anticipo', errorAnticipo, true)}
              />
            </div>
            <button
              type="button"
              onClick={() => onCambio('anticipo', textoMonto(totales.minimo))}
              aria-label={`Poner el anticipo mínimo: ${pctTexto} % del total, ${minimo}`}
              title={`Anticipo mínimo: ${minimo}`}
              className="flex min-h-[2.75rem] flex-shrink-0 items-center justify-center rounded-xl border border-pier-verde/30 bg-pier-verde/10 px-3.5 text-sm font-bold tabular-nums text-pier-verde-oscuro transition-colors hover:bg-pier-verde/15 presionable"
            >
              {pctTexto} %
            </button>
          </div>
        </Campo>
      </div>

      <dl className="h-fit space-y-2 rounded-2xl border border-gray-100 bg-pier-arena/60 p-4 text-sm">
        <div className={FILA}>
          <dt className="text-gray-600">Subtotal</dt>
          <dd className="tabular-nums text-gray-800">{moneda(totales.subtotal / 100)}</dd>
        </div>
        {totales.descuento > 0 && (
          <div className={FILA}>
            <dt className="text-gray-600">Descuento</dt>
            <dd className="tabular-nums text-gray-800">−{moneda(totales.descuento / 100)}</dd>
          </div>
        )}
        <div className={`${FILA} border-t border-gray-200 pt-2`}>
          <dt className="font-bold text-gray-800">Total</dt>
          <dd className="text-lg font-bold tabular-nums text-gray-900">{moneda(totales.total / 100)}</dd>
        </div>
        <div className={FILA}>
          <dt className="text-gray-600">Anticipo</dt>
          <dd className="tabular-nums text-gray-800">{moneda(totales.anticipo / 100)}</dd>
        </div>
        <div className={`${FILA} rounded-xl bg-white px-3 py-2`}>
          <dt className="font-semibold text-gray-800">Saldo al recoger</dt>
          <dd className="text-base font-bold tabular-nums text-gray-900">{moneda(totales.saldo / 100)}</dd>
        </div>
      </dl>
    </div>
  );
}
