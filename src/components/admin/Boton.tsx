import type { ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { LoaderCircle, type LucideIcon } from 'lucide-react';

export type VarianteBoton = 'principal' | 'secundario' | 'peligro';

// Botón del panel (contrato §1): rounded-lg, h-9, sin sombra.
//   principal  → fondo del acento del panel (morado-800 en dirección)
//   secundario → blanco con borde stone-300
//   peligro    → rojo, para borrar o rechazar
const BASE =
  'inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50';

const VARIANTES: Record<VarianteBoton, string> = {
  principal: 'bg-acento text-white hover:bg-acento/90',
  secundario: 'border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 hover:text-stone-900',
  peligro: 'bg-red-700 text-white hover:bg-red-800',
};

interface BotonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton;
  /** Ícono a la izquierda del texto (16 px) */
  icono?: LucideIcon;
  /** Muestra un indicador y deshabilita el botón (p. ej. mientras guarda) */
  cargando?: boolean;
}

/** Botón del panel. Por defecto type="button" (no envía formularios por accidente). */
const Boton = ({
  variante = 'principal',
  icono: Icono,
  cargando = false,
  type = 'button',
  className = '',
  disabled,
  children,
  ...resto
}: BotonProps) => (
  <button
    type={type}
    disabled={disabled || cargando}
    aria-busy={cargando || undefined}
    className={`${BASE} ${VARIANTES[variante]} ${className}`}
    {...resto}
  >
    {cargando ? (
      <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
    ) : (
      Icono && <Icono size={16} aria-hidden="true" />
    )}
    {children}
  </button>
);

interface BotonEnlaceProps extends LinkProps {
  variante?: VarianteBoton;
  icono?: LucideIcon;
}

/** Enlace de react-router con la misma apariencia que Boton (p. ej. "Nueva comanda") */
export const BotonEnlace = ({ variante = 'principal', icono: Icono, className = '', children, ...resto }: BotonEnlaceProps) => (
  <Link className={`${BASE} ${VARIANTES[variante]} ${className}`} {...resto}>
    {Icono && <Icono size={16} aria-hidden="true" />}
    {children}
  </Link>
);

export default Boton;
