import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { LoaderCircle, PackageCheck, TriangleAlert } from 'lucide-react';
import type { DetalleConMontos } from '../tipos';
import { aNumero, moneda } from '../utilidades';
import Modal from './Modal';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, areasSinConfirmar, listaAreas, parsearMonto } from './presentacion';

interface ModalEntregarProps {
  /** Con montos: el saldo pendiente se propone como saldo cobrado */
  comanda: DetalleConMontos;
  procesando: boolean;
  error: string | null;
  onConfirmar: (saldoCobrado: number) => void;
  onCerrar: () => void;
}

/** Marcar entregada: el saldo cobrado viene prellenado con el saldo pendiente */
const ModalEntregar = ({ comanda, procesando, error, onConfirmar, onCerrar }: ModalEntregarProps) => {
  const idFormulario = useId();
  const idCampo = useId();
  const idAyuda = useId();
  const campo = useRef<HTMLInputElement>(null);
  const saldoPendiente = aNumero(comanda.saldo);
  const [valor, setValor] = useState(saldoPendiente.toFixed(2));
  const [tocado, setTocado] = useState(false);
  const monto = parsearMonto(valor);
  const invalido = monto === null;
  const faltan = areasSinConfirmar(comanda.firmas);

  // Al abrir, el saldo propuesto queda seleccionado: se confirma tal cual o se escribe encima
  useEffect(() => {
    campo.current?.select();
  }, []);

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setTocado(true);
    if (monto === null) {
      campo.current?.focus();
      return;
    }
    onConfirmar(monto);
  };

  return (
    <Modal
      titulo={`Marcar entregada la comanda #${comanda.folio}`}
      icono={PackageCheck}
      acentoIcono="bg-emerald-100 text-emerald-700"
      onCerrar={onCerrar}
      bloqueado={procesando}
      enfoqueInicial={campo}
      descripcion={
        <p>
          Registra cuánto se cobró al entregar. El saldo pendiente es{' '}
          <span className="font-semibold text-gray-800">{moneda(saldoPendiente)}</span> (total {moneda(comanda.total)}{' '}
          menos anticipo {moneda(comanda.anticipo)}).
        </p>
      }
      pie={
        <>
          <button type="button" onClick={onCerrar} disabled={procesando} className={BOTON_SECUNDARIO}>
            Volver
          </button>
          <button type="submit" form={idFormulario} disabled={procesando} className={BOTON_PRIMARIO}>
            {procesando ? (
              <>
                <LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> Guardando…
              </>
            ) : (
              <>
                <PackageCheck size={17} aria-hidden="true" /> Marcar entregada
              </>
            )}
          </button>
        </>
      }
    >
      <form id={idFormulario} onSubmit={enviar} noValidate className="space-y-4">
        <div>
          <label htmlFor={idCampo} className="block text-sm font-semibold text-gray-700">
            Saldo cobrado
          </label>
          <div className="relative mt-1.5">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-semibold text-gray-400" aria-hidden="true">
              $
            </span>
            <input
              ref={campo}
              id={idCampo}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={valor}
              onChange={(evento) => setValor(evento.target.value)}
              onBlur={() => setTocado(true)}
              disabled={procesando}
              aria-invalid={tocado && invalido}
              aria-describedby={idAyuda}
              className="min-h-[52px] w-full rounded-xl border-2 border-gray-200 pl-8 pr-3 text-lg font-semibold tabular-nums text-gray-800 focus:border-pier-verde focus:outline-none disabled:bg-gray-50"
            />
          </div>
          <p id={idAyuda} className={`mt-1.5 text-xs ${tocado && invalido ? 'text-red-600' : 'text-gray-500'}`}>
            {tocado && invalido
              ? 'Escribe una cantidad válida: 0 o más, con hasta dos decimales.'
              : monto !== null && monto !== saldoPendiente
                ? `Es distinto del saldo pendiente (${moneda(saldoPendiente)}). Revisa que sea correcto.`
                : 'Si no se cobró nada, escribe 0.'}
          </p>
        </div>

        {faltan.length > 0 && (
          <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
            <TriangleAlert size={17} className="mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
            <p>
              Producción aún no confirma la versión actual: {faltan.length > 1 ? 'faltan' : 'falta'} {listaAreas(faltan)}.
              Puedes entregarla de todos modos.
            </p>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
};

export default ModalEntregar;
