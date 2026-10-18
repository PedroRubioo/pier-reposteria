import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EstadoVacioProps {
  /** Qué no hay (p. ej. "Sin mensajes por ahora") */
  titulo: string;
  /** Por qué o qué hacer después */
  descripcion?: ReactNode;
  /** Un Boton o BotonEnlace opcional */
  accion?: ReactNode;
  /** Ícono gris de apoyo, sin cuadrito de color */
  icono?: LucideIcon;
}

// Lista o tabla sin elementos (contrato §1). Va dentro de la tarjeta o tabla
// que estaría vacía; no trae borde propio.
const EstadoVacio = ({ titulo, descripcion, accion, icono: Icono }: EstadoVacioProps) => (
  <div className="flex flex-col items-center px-6 py-12 text-center">
    {Icono && <Icono size={24} className="mb-3 text-stone-400" aria-hidden="true" />}
    <p className="text-[15px] font-semibold text-stone-900">{titulo}</p>
    {descripcion && <p className="mt-1 max-w-sm text-sm text-stone-500">{descripcion}</p>}
    {accion && <div className="mt-4">{accion}</div>}
  </div>
);

export default EstadoVacio;
