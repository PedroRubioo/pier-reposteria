import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { BOTON_SECUNDARIO, PRESIONABLE } from '../movimiento/clases';
import { CURVA, DURACION } from '../movimiento/tokens';
import type { ResultadoFinal } from './pagoPendiente';

// Resultado definitivo de un cobro que no terminó en pedido (§4.5): se
// devolvió (409 COBRO_DEVUELTO), quedó sin pedido y sin devolución (500
// COBRO_SIN_PEDIDO: la sucursal ya fue avisada) o el banco no cobró. El
// texto es el del servidor. Entra con una sacudida corta (motion la quita
// con movimiento reducido).

export type ResultadoCobro = Exclude<ResultadoFinal, { tipo: 'registrado' }>;

const TITULOS: Record<ResultadoCobro['tipo'], string> = {
  devuelto: 'No pudimos hacer tu pedido y te devolvimos el pago',
  sin_pedido: 'Tu pago se cobró pero el pedido no se registró',
  no_cobrado: 'El pago no se completó',
};

interface Props {
  resultado: ResultadoCobro;
  onCerrar?: () => void;
  /** «Ir al carrito» */
  irAlCarrito?: boolean;
}

export function AvisoCobro({ resultado, onCerrar, irAlCarrito = false }: Props) {
  const grave = resultado.tipo === 'sin_pedido';
  return (
    <motion.div
      role="alert"
      initial={{ opacity: 0, x: 0 }}
      animate={{ opacity: 1, x: [0, -6, 6, -3, 3, 0] }}
      transition={{ opacity: { duration: DURACION.corta }, x: { duration: DURACION.larga, ease: CURVA.estandar } }}
      className={`relative rounded-2xl p-5 pr-14 shadow-sm ring-1 ${grave ? 'bg-red-50 ring-red-200' : 'bg-amber-50 ring-amber-200'}`}
    >
      <p className="text-[15px] font-semibold text-gray-900">{TITULOS[resultado.tipo]}</p>
      <p className="mt-1 text-[14px] text-gray-700">{resultado.mensaje}</p>
      {irAlCarrito && (
        <Link to="/cliente/carrito" className={`${BOTON_SECUNDARIO} mt-4`}>
          Ir al carrito
        </Link>
      )}
      {onCerrar && (
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar aviso"
          className={`absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-xl text-gray-600 hover:bg-black/5 hover:text-gray-900 ${PRESIONABLE}`}
        >
          <X size={18} aria-hidden="true" />
        </button>
      )}
    </motion.div>
  );
}
