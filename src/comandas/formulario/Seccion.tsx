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
    <section id={id} aria-labelledby={`${id}-titulo`} className="tarjeta-admin scroll-mt-6 p-4 anim-aparicion sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-pier-verde/10 text-pier-verde-oscuro">
            <Icono size={20} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 id={`${id}-titulo`} className="font-bold text-gray-800">
              {titulo}
            </h3>
            {descripcion && <p className="mt-0.5 text-xs text-gray-500">{descripcion}</p>}
          </div>
        </div>
        {extra}
      </div>
      {children}
    </section>
  );
}
