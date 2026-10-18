import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface SeccionProps {
  id: string;
  titulo: string;
  descripcion?: string;
  icono: LucideIcon;
  /** Algo a la derecha del título (un contador, un botón) */
  extra?: ReactNode;
  children: ReactNode;
}

// Tarjeta de una sección del formulario: ícono, título y contenido.
export default function Seccion({ id, titulo, descripcion, icono: Icono, extra, children }: SeccionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="tarjeta-admin scroll-mt-6 p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <Icono size={18} className="mt-0.5 flex-shrink-0 text-stone-400" aria-hidden="true" />
          <div className="min-w-0">
            <h2 id={`${id}-titulo`} className="text-[15px] font-semibold text-stone-900">
              {titulo}
            </h2>
            {descripcion && <p className="mt-0.5 text-xs text-stone-500">{descripcion}</p>}
          </div>
        </div>
        {extra}
      </div>
      {children}
    </section>
  );
}
