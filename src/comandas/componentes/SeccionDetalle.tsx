import { useId } from 'react';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface SeccionDetalleProps {
  titulo: string;
  icono: LucideIcon;
  /** Algo pequeño a la derecha del título (un conteo, un chip) */
  extra?: ReactNode;
  children: ReactNode;
}

/** Tarjeta de sección del detalle, con su título enlazado para lectores de pantalla */
const SeccionDetalle = ({ titulo, icono: Icono, extra, children }: SeccionDetalleProps) => {
  const id = useId();
  return (
    <section aria-labelledby={id} className="tarjeta-admin p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id={id} className="flex items-center gap-2 text-[15px] font-semibold text-stone-900">
          <Icono size={17} className="shrink-0 text-stone-400" aria-hidden="true" />
          {titulo}
        </h2>
        {extra}
      </div>
      {children}
    </section>
  );
};

export default SeccionDetalle;
