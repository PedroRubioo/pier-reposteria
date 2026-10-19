import type { Ref } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2, RotateCw } from 'lucide-react';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { TARJETA } from '../movimiento/clases';
import { CURVA, DURACION } from '../movimiento/tokens';
import { dinero } from '../utilidades/texto';
import { referenciaPago } from './pagoPendiente';
import type { EstadoRegistro } from './usePagoPendiente';

// Aviso de un cobro hecho cuyo pedido falta registrar (§4.5). Lo muestran
// Checkout y Carrito mientras exista el pago pendiente. Mientras se registra
// es una tarjeta neutra con spinner; si después de los reintentos no hubo
// respuesta definitiva, pasa a ámbar con «Reintentar», que repite /confirmar
// con el MISMO intent. Nunca va junto a un botón de pagar.

interface Props {
  estado: Exclude<EstadoRegistro, { fase: 'libre' }>;
  onReintentar: () => void;
  /** Para llevar el foco aquí desde «Continuar al pago» del carrito */
  ref?: Ref<HTMLDivElement>;
}

export function AvisoPagoPendiente({ estado, onReintentar, ref }: Props) {
  const registrando = estado.fase === 'registrando';
  const titulo = registrando
    ? estado.procesando
      ? 'Tu banco está procesando el pago…'
      : 'Estamos registrando tu pedido…'
    : estado.procesando
      ? 'Tu banco sigue procesando el pago; no vuelvas a pagar.'
      : 'Tu pago quedó hecho; falta registrar tu pedido. No vuelvas a pagar.';

  return (
    <motion.div
      ref={ref}
      tabIndex={-1}
      role={registrando ? 'status' : 'alert'}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURACION.media, ease: CURVA.entrada }}
      className={`p-5 outline-none transition-[background-color,box-shadow] duration-200 focus-visible:ring-2 ${
        registrando
          ? `${TARJETA} focus-visible:ring-pier-verde`
          : 'rounded-2xl bg-amber-50 shadow-sm ring-1 ring-amber-200 focus-visible:ring-amber-500'
      }`}
    >
      <p className="flex items-start gap-2 text-[15px] font-semibold text-gray-900">
        {registrando && (
          <Loader2 size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-pier-verde motion-safe:animate-spin" />
        )}
        {titulo}
      </p>
      <AnimatePresence initial={false}>
        {!registrando && (
          <motion.p
            key="detalle"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURACION.media, ease: CURVA.entrada }}
            className="mt-1 text-[14px] text-gray-700"
          >
            {estado.mensaje ||
              'No pudimos confirmarlo con el servidor. Revisa tu conexión y vuelve a intentarlo: no se te cobrará otra vez.'}
          </motion.p>
        )}
      </AnimatePresence>
      <p className="mt-2 text-[13px] tabular-nums text-gray-600">
        Pago de {dinero(estado.pago.total)} · referencia {referenciaPago(estado.pago.payment_intent_id)}
      </p>
      {!registrando && (
        <BotonMovimiento variante="secundario" className="mt-4" onClick={onReintentar}>
          <RotateCw size={16} aria-hidden="true" />
          Reintentar
        </BotonMovimiento>
      )}
    </motion.div>
  );
}
