import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EstadoVacioProps {
  icono: LucideIcon;
  titulo: string;
  texto?: string;
  accion?: ReactNode;
  /** 'error' lo anuncia al lector de pantalla y lo pinta en rojo */
  tono?: 'neutro' | 'error';
}

/** Lista vacía, búsqueda sin resultados o error de carga, con una salida clara */
const EstadoVacio = ({ icono: Icono, titulo, texto, accion, tono = 'neutro' }: EstadoVacioProps) => (
  <div role={tono === 'error' ? 'alert' : undefined} className="tarjeta-admin px-6 py-12 text-center">
    <Icono
      size={24}
      className={`mx-auto mb-3 ${tono === 'error' ? 'text-red-700' : 'text-stone-400'}`}
      aria-hidden="true"
    />
    <h2 className="text-[15px] font-semibold text-stone-900">{titulo}</h2>
    {texto && <p className="mx-auto mt-1 max-w-md text-sm text-stone-500">{texto}</p>}
    {accion && <div className="mt-5 flex flex-wrap justify-center gap-2">{accion}</div>}
  </div>
);

export default EstadoVacio;
