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
    <section aria-labelledby={id} className="tarjeta-admin p-4 anim-aparicion sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 id={id} className="flex items-center gap-2.5 font-bold text-gray-800">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500">
            <Icono size={17} aria-hidden="true" />
          </span>
          {titulo}
        </h3>
        {extra}
      </div>
      {children}
    </section>
  );
};

export default SeccionDetalle;
