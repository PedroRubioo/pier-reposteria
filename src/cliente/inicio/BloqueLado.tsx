import { useId } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Aparecer } from '../movimiento/Aparecer';

// Un bloque de las columnas laterales del Inicio: título, una acción
// opcional («Ver todos») y su contenido. Entra una vez al aparecer en
// pantalla (también dentro de la columna fija, que tiene su propio scroll);
// los bloques de una misma columna llegan en cascada con `retraso`.

/** Título de un bloque lateral: el h2 de sección a la medida de una columna de 240-440 px */
export const TITULO_LADO = 'font-heading text-lg font-semibold leading-snug text-gray-900';

interface Props {
  titulo: string;
  accion?: { texto: string; a: string };
  /** Segundos antes de entrar (cascada dentro de la columna) */
  retraso?: number;
  children: ReactNode;
}

export function BloqueLado({ titulo, accion, retraso = 0, children }: Props) {
  const idTitulo = useId();
  return (
    <Aparecer como="section" aria-labelledby={idTitulo} retraso={retraso}>
      <div className="mb-2.5 flex items-baseline justify-between gap-3 px-0.5">
        <h2 id={idTitulo} className={TITULO_LADO}>
          {titulo}
        </h2>
        {accion && (
          <Link
            to={accion.a}
            className="group inline-flex shrink-0 items-center gap-1 rounded-md text-[13px] font-semibold text-pier-verde-oscuro hover:underline"
          >
            {accion.texto}
            <ArrowRight
              size={14}
              aria-hidden="true"
              className="transition-transform duration-150 ease-out motion-safe:group-hover:translate-x-1"
            />
          </Link>
        )}
      </div>
      {children}
    </Aparecer>
  );
}
