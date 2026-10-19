import { AnimatePresence, motion } from 'motion/react';
import type { HTMLMotionProps } from 'motion/react';
import type { ReactNode, Ref } from 'react';
import { Loader2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { PalomitaAnimada } from './PalomitaAnimada';
import { useMovimientoReducido } from './useMovimientoReducido';
import { CURVA, DURACION } from './tokens';

// Botón del cliente (§1.2 y §2.3, punto 4): se comprime al presionar y sube
// 1 px con el cursor (solo sin movimiento reducido; motion ignora el hover
// táctil). El cambio entre contenido, spinner y éxito cruza con opacidad.
// El ancho no salta: el contenido normal (y el de éxito) quedan invisibles
// en la misma celda, así el botón siempre mide lo del más ancho.

export type PropsBoton = Omit<HTMLMotionProps<'button'>, 'children'> & {
  variante?: 'primario' | 'secundario' | 'fantasma' | 'peligro';
  /** h-9 · h-11 · h-12 */
  tamano?: 'sm' | 'md' | 'lg';
  /** Spinner, aria-busy y deshabilitado */
  cargando?: boolean;
  /** Muestra PalomitaAnimada + textoExito en lugar del contenido */
  exito?: boolean;
  /** P. ej. 'Agregado' */
  textoExito?: string;
  /** A la derecha; se mueve 4 px con el cursor (flechas) */
  icono?: LucideIcon;
  /** En React 19 es una prop (p. ej. para medir o sacudir el botón) */
  ref?: Ref<HTMLButtonElement>;
  children: ReactNode;
};

const VARIANTES = {
  primario: 'bg-pier-verde text-white hover:bg-pier-verde-oscuro',
  secundario: 'bg-white text-pier-verde-oscuro ring-1 ring-pier-verde/30 hover:bg-pier-verde/5',
  fantasma: 'text-pier-verde-oscuro hover:bg-pier-verde/10',
  peligro: 'bg-red-700 text-white hover:bg-red-800',
} as const;

const TAMANOS = {
  sm: { alto: 'h-9 text-sm', relleno: 'px-4', icono: 16 },
  md: { alto: 'h-11 text-[15px]', relleno: 'px-5', icono: 18 },
  lg: { alto: 'h-12 text-base', relleno: 'px-6', icono: 18 },
} as const;

const CRUCE = {
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -4 },
  transition: { duration: DURACION.corta, ease: CURVA.estandar },
} as const;

/** Con movimiento reducido el cruce es solo de opacidad */
const CRUCE_REDUCIDO = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: DURACION.corta, ease: CURVA.estandar },
} as const;

export function BotonMovimiento({
  variante = 'primario',
  tamano = 'md',
  cargando = false,
  exito = false,
  textoExito,
  icono: Icono,
  className,
  disabled,
  type = 'button',
  ref,
  children,
  ...resto
}: PropsBoton) {
  const reducido = useMovimientoReducido();
  const medida = TAMANOS[tamano];
  const relleno = variante === 'fantasma' ? 'px-3' : medida.relleno;
  const inactivo = Boolean(disabled) || cargando;
  const conMovimiento = !reducido && !inactivo;

  const normal = (
    <>
      {children}
      {Icono && (
        <Icono
          size={medida.icono}
          aria-hidden="true"
          className="shrink-0 transition-transform duration-150 ease-out motion-safe:group-hover:translate-x-1"
        />
      )}
    </>
  );
  const conExito = (
    <>
      <PalomitaAnimada tamano={medida.icono + 4} className="text-current" />
      {textoExito}
    </>
  );
  const estado = cargando ? 'cargando' : exito ? 'exito' : 'normal';
  const cruce = reducido ? CRUCE_REDUCIDO : CRUCE;

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={inactivo}
      aria-busy={cargando || undefined}
      whileTap={conMovimiento ? { scale: 0.97 } : undefined}
      whileHover={conMovimiento ? { y: -1 } : undefined}
      className={`group relative inline-flex select-none items-center justify-center rounded-xl font-semibold transition-[color,background-color,border-color,box-shadow,opacity] duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-60 ${medida.alto} ${relleno} ${VARIANTES[variante]} ${className ?? ''}`}
      {...resto}
    >
      <span className="grid place-items-center">
        {/* Medidas invisibles: el ancho del contenido normal y del de éxito */}
        <span aria-hidden="true" className="invisible col-start-1 row-start-1 inline-flex items-center gap-2 whitespace-nowrap">
          {normal}
        </span>
        {textoExito && (
          <span aria-hidden="true" className="invisible col-start-1 row-start-1 inline-flex items-center gap-2 whitespace-nowrap">
            <span className="inline-block shrink-0" style={{ width: medida.icono + 4, height: medida.icono + 4 }} />
            {textoExito}
          </span>
        )}
        <span className="col-start-1 row-start-1 inline-flex items-center justify-center">
          <AnimatePresence mode="wait" initial={false}>
            {estado === 'cargando' ? (
              <motion.span key="cargando" {...cruce} className="inline-flex items-center gap-2 whitespace-nowrap">
                <Loader2 size={medida.icono} aria-hidden="true" className="motion-safe:animate-spin" />
                <span className="sr-only">{children}</span>
              </motion.span>
            ) : estado === 'exito' ? (
              <motion.span key="exito" {...cruce} className="inline-flex items-center gap-2 whitespace-nowrap">
                {conExito}
              </motion.span>
            ) : (
              <motion.span key="normal" {...cruce} className="inline-flex items-center gap-2 whitespace-nowrap">
                {normal}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </span>
    </motion.button>
  );
}
