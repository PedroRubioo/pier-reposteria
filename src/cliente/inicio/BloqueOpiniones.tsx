import { Link } from 'react-router-dom';
import { BadgeCheck } from 'lucide-react';
import type { ResenaApi } from '../api/tipos';
import { Esqueleto } from '../componentes/Esqueleto';
import { Estrellas } from '../componentes/Estrellas';
import { Aparecer } from '../movimiento/Aparecer';
import { TARJETA } from '../movimiento/clases';
import { retrasoEscalon } from '../movimiento/tokens';
import { legible } from '../utilidades/texto';
import { BloqueLado } from './BloqueLado';

// «Lo que dicen de Pier» (§3.3), desde 1280 px en la derecha: opiniones
// reales de /api/resenas/destacadas (aprobadas, de 5 estrellas, sin
// groserías y de autores distintos). Las estrellas se llenan en cascada, el
// comentario va en 3 renglones, el autor con la inicial del apellido («Ana
// L.») y el producto enlaza a sus opiniones. Sin comillas decorativas ni
// avatares inventados. Vacío o con error no se pinta.

interface Props {
  opiniones: readonly ResenaApi[];
  /** Cuántas pinta con este ancho; 0 = el bloque no va aquí */
  limite: number;
  cargando: boolean;
  retraso?: number;
}

/** «Ana L.»: el nombre de pila y la inicial del apellido */
function autorCorto(nombre: string | undefined, apellido: string | null | undefined): string {
  const pila = legible(nombre).split(/\s+/)[0] ?? '';
  const inicial = Array.from(legible(apellido))[0];
  return [pila, inicial ? `${inicial.toUpperCase()}.` : ''].filter(Boolean).join(' ');
}

export function BloqueOpiniones({ opiniones, limite, cargando, retraso }: Props) {
  if (limite <= 0) return null;
  if (cargando) {
    return (
      <BloqueLado titulo="Lo que dicen de Pier" retraso={retraso}>
        <div aria-hidden="true" className="space-y-3">
          {Array.from({ length: limite }, (_, i) => (
            <div key={i} className={`space-y-2.5 p-4 ${TARJETA}`}>
              <Esqueleto className="h-3.5 w-24" />
              <Esqueleto className="h-3 w-full" />
              <Esqueleto className="h-3 w-4/5" />
              <Esqueleto className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      </BloqueLado>
    );
  }
  const visibles = opiniones.slice(0, limite);
  if (visibles.length === 0) return null;
  return (
    <BloqueLado titulo="Lo que dicen de Pier" retraso={retraso}>
      <ul className="space-y-3">
        {visibles.map((opinion, i) => {
          const titulo = legible(opinion.titulo);
          const producto = legible(opinion.producto_nombre);
          const autor = autorCorto(opinion.autor_nombre, opinion.autor_apellido);
          return (
            <Aparecer key={opinion.id} como="li" retraso={retrasoEscalon(i)} className={`p-4 ${TARJETA}`}>
              <Estrellas valor={opinion.rating} tamano={15} animar />
              {titulo && <p className="mt-2 text-[15px] font-semibold leading-snug text-gray-900">{titulo}</p>}
              <p className={`line-clamp-3 text-[14px] leading-relaxed text-gray-700 ${titulo ? 'mt-1' : 'mt-2'}`}>
                {legible(opinion.comentario)}
              </p>
              <p className="mt-2.5 text-[13px] text-gray-600">
                {autor && <span className="font-medium text-gray-800">{autor}</span>}
                {autor && producto && ' · '}
                {producto && opinion.producto_id !== undefined && (
                  <>
                    sobre{' '}
                    <Link
                      to={`/cliente/producto/${opinion.producto_id}#opiniones`}
                      className="rounded-sm font-medium text-pier-verde-oscuro hover:underline"
                    >
                      {producto}
                    </Link>
                  </>
                )}
              </p>
              {opinion.verificada && (
                <p className="mt-1 flex items-center gap-1 text-[13px] font-medium text-emerald-700">
                  <BadgeCheck size={14} aria-hidden="true" />
                  Compra verificada
                </p>
              )}
            </Aparecer>
          );
        })}
      </ul>
    </BloqueLado>
  );
}
