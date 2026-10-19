import { motion } from 'motion/react';
import { BadgeCheck, ThumbsUp } from 'lucide-react';
import type { ResenaApi } from '../api/tipos';
import { Estrellas } from '../componentes/Estrellas';
import { NumeroAnimado } from '../movimiento/NumeroAnimado';
import { PRESIONABLE } from '../movimiento/clases';
import { RESORTE } from '../movimiento/tokens';
import { fechaCorta, legible } from '../utilidades/texto';

// Una opinión publicada (§4.3): quién, cuándo, calificación, «Compra
// verificada», el texto, la respuesta de Pier (con su barra dorada visible:
// antes usaba una clase de borde que Tailwind no tiene) y «Útil», conectado
// al servidor.
// La propia lleva «Tú» y no tiene «Útil».

export interface EstadoUtil {
  marcada: boolean;
  conteo: number;
}

interface Props {
  resena: ResenaApi;
  propia: boolean;
  /** null: sin botón («Útil» no cargó, o es la propia) */
  util: EstadoUtil | null;
  onUtil?: () => void;
}

const nombreAutor = (resena: ResenaApi): string => {
  const nombre = legible(resena.autor_nombre) || 'Cliente';
  const inicial = Array.from(legible(resena.autor_apellido))[0];
  return inicial ? `${nombre} ${inicial.toUpperCase()}.` : nombre;
};

export function TarjetaOpinion({ resena, propia, util, onUtil }: Props) {
  const autor = propia ? 'Tú' : nombreAutor(resena);
  const titulo = legible(resena.titulo);
  const respuesta = legible(resena.respuesta_negocio);
  const conteoVisible = util ? util.conteo : (resena.util_count ?? 0);

  return (
    <article className="py-5">
      <header className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pier-dorado-claro/60 text-[15px] font-semibold text-pier-verde-oscuro"
        >
          {Array.from(autor)[0]?.toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-2 text-[15px] font-semibold text-gray-900">
            {autor}
            <time dateTime={resena.created_at} className="text-[13px] font-normal text-gray-500">
              {fechaCorta(resena.created_at)}
            </time>
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <Estrellas valor={resena.rating} tamano={14} />
            {resena.verificada && (
              <span className="inline-flex items-center gap-1 text-[13px] text-emerald-700">
                <BadgeCheck size={14} aria-hidden="true" />
                Compra verificada
              </span>
            )}
          </div>
        </div>
      </header>

      <div className="mt-3 sm:pl-[52px]">
        {titulo && <h3 className="text-[15px] font-semibold text-gray-900">{titulo}</h3>}
        <p className="whitespace-pre-line break-words text-[15px] text-gray-700">{legible(resena.comentario)}</p>

        {respuesta && (
          <div className="mt-3 rounded-r-xl border-l-[3px] border-pier-dorado bg-pier-arena/70 py-2.5 pl-3 pr-3">
            <p className="text-[13px] font-semibold text-gray-900">Respuesta de Pier</p>
            <p className="mt-0.5 whitespace-pre-line break-words text-[14px] text-gray-700">{respuesta}</p>
          </div>
        )}

        {util && onUtil ? (
          <button
            type="button"
            onClick={onUtil}
            aria-pressed={util.marcada}
            className={`-ml-2.5 mt-2 inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold ${
              util.marcada ? 'text-pier-verde-oscuro' : 'text-gray-600 hover:text-gray-900'
            } hover:bg-pier-verde/10 ${PRESIONABLE}`}
          >
            <motion.span
              key={util.marcada ? 'marcada' : 'sin-marcar'}
              className="inline-flex"
              initial={util.marcada ? { scale: 0.5 } : false}
              animate={{ scale: 1 }}
              transition={RESORTE.rebote}
            >
              <ThumbsUp size={15} aria-hidden="true" className={util.marcada ? 'fill-pier-verde text-pier-verde-oscuro' : undefined} />
            </motion.span>
            Útil
            {util.conteo > 0 && <NumeroAnimado valor={util.conteo} className="font-medium text-gray-600" />}
          </button>
        ) : (
          conteoVisible > 0 && (
            <p className="mt-2 text-[13px] text-gray-600">
              {conteoVisible === 1 ? A_UNA_PERSONA : `A ${conteoVisible} personas les pareció útil`}
            </p>
          )
        )}
      </div>
    </article>
  );
}

const A_UNA_PERSONA = 'A 1 persona le pareció útil';
