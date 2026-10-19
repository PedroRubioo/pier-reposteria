import { useRef } from 'react';
import { motion } from 'motion/react';
import { Heart } from 'lucide-react';
import { guardarFavorito, quitarFavorito } from '../api/favoritos';
import { mensajeError } from '../api/http';
import { CURVA } from '../movimiento/tokens';
import { useAvisos } from './Avisos';

// Corazón de favoritos, optimista: cambia al instante (onCambio) y, si el
// servidor falla, regresa al estado anterior y avisa. Al guardarse hace
// «pop» y se rellena de rojo. El nombre del botón no cambia; su estado lo
// dice aria-pressed.

interface Props {
  productoId: number;
  /** El nombre ya legible */
  nombre: string;
  activo: boolean;
  onCambio: (activo: boolean) => void;
  /** md: 44 px · sm: 36 px visibles (el área táctil sigue siendo de 44) */
  tamano?: 'sm' | 'md';
}

export function CorazonFavorito({ productoId, nombre, activo, onCambio, tamano = 'md' }: Props) {
  const { avisar } = useAvisos();
  // Solo la última petición puede revertir (dos toques rápidos no se pisan)
  const ultima = useRef(0);

  const alternar = async () => {
    const nuevo = !activo;
    const turno = ++ultima.current;
    onCambio(nuevo);
    try {
      if (nuevo) await guardarFavorito(productoId);
      else await quitarFavorito(productoId);
    } catch (error) {
      if (turno !== ultima.current) return;
      onCambio(!nuevo);
      avisar(
        nuevo ? `No pudimos guardar "${nombre}" en favoritos. ${mensajeError(error)}` : `No pudimos quitar "${nombre}" de favoritos. ${mensajeError(error)}`,
        'error',
      );
    }
  };

  const chico = tamano === 'sm';
  return (
    <button
      type="button"
      onClick={alternar}
      aria-pressed={activo}
      aria-label={`Guardar ${nombre} en favoritos`}
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full bg-white/95 shadow-sm ring-1 ring-black/5 transition-colors duration-150 hover:bg-white ${
        chico ? 'h-9 w-9 after:absolute after:-inset-1 after:content-[""]' : 'h-11 w-11'
      }`}
    >
      <motion.span
        className="inline-flex"
        initial={false}
        animate={activo ? { scale: [1, 1.25, 1] } : { scale: 1 }}
        transition={{ duration: 0.35, ease: CURVA.estandar, times: [0, 0.4, 1] }}
      >
        <Heart
          size={chico ? 17 : 20}
          aria-hidden="true"
          className={`transition-colors duration-150 ${activo ? 'fill-red-600 text-red-600' : 'fill-transparent text-gray-700'}`}
        />
      </motion.span>
    </button>
  );
}
