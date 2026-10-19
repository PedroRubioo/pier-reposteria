import { useState } from 'react';
import { motion } from 'motion/react';
import { RotateCw } from 'lucide-react';
import { Aparecer } from '../movimiento/Aparecer';
import { PRESIONABLE, TARJETA } from '../movimiento/clases';
import { CURVA, DURACION } from '../movimiento/tokens';

// Error de carga con «Reintentar» (§1.4: qué pasó + qué hacer). Un 500 o el
// servidor dormido ya no se ven como «no tienes nada». El ícono del botón
// da una vuelta cada vez que se reintenta.

interface Props {
  titulo?: string;
  /** Qué pasó y qué hacer: «No pudimos cargar tus pedidos. Revisa tu conexión…» */
  mensaje: string;
  onReintentar: () => void;
}

export function EstadoError({ titulo = 'No pudimos cargar esta información', mensaje, onReintentar }: Props) {
  const [vueltas, setVueltas] = useState(0);

  return (
    <Aparecer>
      <div role="alert" className={`${TARJETA} px-5 py-8 text-center sm:px-8`}>
        <h2 className="text-lg font-semibold text-gray-900">{titulo}</h2>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-gray-700">{mensaje}</p>
        <button
          type="button"
          onClick={() => {
            setVueltas((n) => n + 1);
            onReintentar();
          }}
          className={`mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 text-[15px] font-semibold text-pier-verde-oscuro ring-1 ring-pier-verde/30 hover:bg-pier-verde/5 ${PRESIONABLE}`}
        >
          <motion.span
            aria-hidden="true"
            className="inline-flex"
            animate={{ rotate: vueltas * 360 }}
            transition={{ duration: DURACION.larga, ease: CURVA.estandar }}
          >
            <RotateCw size={16} />
          </motion.span>
          Reintentar
        </button>
      </div>
    </Aparecer>
  );
}
