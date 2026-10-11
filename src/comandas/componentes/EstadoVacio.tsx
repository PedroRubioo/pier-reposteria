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
  <div role={tono === 'error' ? 'alert' : undefined} className="tarjeta-admin px-6 py-12 text-center anim-aparicion">
    <div
      className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${
        tono === 'error' ? 'bg-red-50 text-red-500' : 'bg-gray-100 text-gray-400'
      }`}
    >
      <Icono size={28} aria-hidden="true" />
    </div>
    <h3 className="text-base font-semibold text-gray-700">{titulo}</h3>
    {texto && <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">{texto}</p>}
    {accion && <div className="mt-5 flex flex-wrap justify-center gap-2">{accion}</div>}
  </div>
);

export default EstadoVacio;
