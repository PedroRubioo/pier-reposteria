import { motion } from 'motion/react';
import { Check, X } from 'lucide-react';
import type { PasoPedido } from '../utilidades/estadosPedido';
import { CURVA, DURACION, RESORTE } from '../movimiento/tokens';
import { fechaCorta, hora } from '../utilidades/texto';

// Avance de un pedido (o de una solicitud de reembolso): los pasos aparecen
// en secuencia (0.06 s entre uno y otro) y el tramo entre dos pasos se llena
// de arriba abajo hasta el paso actual. Solo transform y opacidad: con
// movimiento reducido, motion deja la opacidad y cada tramo aparece lleno.

const SECUENCIA = 0.06;

const LECTURA: Record<PasoPedido['estado'], string> = {
  hecho: 'hecho',
  actual: 'paso actual',
  pendiente: 'pendiente',
  fallido: 'no se completó',
};

interface Props {
  pasos: PasoPedido[];
  /** Nombre de la lista para el lector de pantalla: «Avance del pedido #…» */
  etiqueta: string;
}

export function LineaTiempoPedido({ pasos, etiqueta }: Props) {
  return (
    <ol aria-label={etiqueta}>
      {pasos.map((paso, i) => {
        const siguiente = pasos[i + 1];
        const retraso = i * SECUENCIA;
        return (
          <motion.li
            key={paso.clave}
            className="relative flex gap-3 pb-5 last:pb-0"
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: DURACION.media, ease: CURVA.entrada, delay: retraso }}
          >
            {siguiente && (
              // Tramo de este punto al siguiente: gris, y lleno si el siguiente ya se alcanzó
              <span aria-hidden="true" className="absolute bottom-0 left-[11px] top-6 w-0.5 overflow-hidden bg-gray-200">
                {siguiente.estado !== 'pendiente' && (
                  <motion.span
                    className={`absolute inset-0 origin-top ${siguiente.estado === 'fallido' ? 'bg-red-700' : 'bg-pier-verde'}`}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ duration: DURACION.media, ease: CURVA.estandar, delay: retraso + SECUENCIA }}
                  />
                )}
              </span>
            )}
            <Punto paso={paso} retraso={retraso} />
            <div className="min-w-0 pt-0.5">
              <p
                className={`text-[14px] leading-5 ${
                  paso.estado === 'pendiente'
                    ? 'text-gray-500'
                    : paso.estado === 'fallido'
                      ? 'font-semibold text-red-700'
                      : paso.estado === 'actual'
                        ? 'font-semibold text-gray-900'
                        : 'text-gray-800'
                }`}
              >
                {paso.texto}
                <span className="sr-only"> ({LECTURA[paso.estado]})</span>
              </p>
              {paso.momento && (
                <p className="mt-0.5 text-[13px] tabular-nums text-gray-500">
                  {fechaCorta(paso.momento)}, {hora(paso.momento)}
                </p>
              )}
              {paso.detalle && <p className="mt-1 text-[13px] text-gray-700">Motivo: {paso.detalle}</p>}
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}

const BASE_PUNTO = 'relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full';

function Punto({ paso, retraso }: { paso: PasoPedido; retraso: number }) {
  if (paso.estado === 'hecho') {
    return (
      <span aria-hidden="true" className={`${BASE_PUNTO} bg-pier-verde text-white`}>
        <Check size={14} strokeWidth={3} />
      </span>
    );
  }
  // Un pedido cancelado termina en gris; una entrega o una solicitud que no se logró, en rojo
  if (paso.estado === 'fallido' || (paso.estado === 'actual' && paso.clave === 'cancelado')) {
    return (
      <span aria-hidden="true" className={`${BASE_PUNTO} text-white ${paso.estado === 'fallido' ? 'bg-red-700' : 'bg-stone-400'}`}>
        <X size={14} strokeWidth={3} />
      </span>
    );
  }
  if (paso.estado === 'actual') {
    return (
      <span aria-hidden="true" className={`${BASE_PUNTO} bg-white ring-2 ring-inset ring-pier-verde`}>
        <motion.span
          className="h-2.5 w-2.5 rounded-full bg-pier-verde"
          initial={{ scale: 0.4 }}
          animate={{ scale: 1 }}
          transition={{ ...RESORTE.rebote, delay: retraso + SECUENCIA }}
        />
      </span>
    );
  }
  return <span aria-hidden="true" className={`${BASE_PUNTO} bg-white ring-2 ring-inset ring-gray-200`} />;
}
