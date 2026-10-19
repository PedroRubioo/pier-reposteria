import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { mensajeError } from '../api/http';
import type { ResenaApi } from '../api/tipos';
import { SelectorEstrellas } from '../componentes/SelectorEstrellas';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { CAMPO, CAMPO_AREA, CAMPO_ERROR, ERROR_CAMPO, ETIQUETA_CAMPO, TARJETA } from '../movimiento/clases';
import { legible } from '../utilidades/texto';
import { guardarResena } from './api';

// Formulario de la opinión propia (§4.3): calificación, título opcional
// (hasta 100, el largo de la columna) y opinión de 10 a 1000 caracteres
// (mínimo y tope solo de la web, §5.0). Sirve para escribirla o editarla;
// el servidor decide si se publica al momento (4 y 5 estrellas) o si la
// revisa el equipo (§5.8). Los errores se ven al intentar enviar.

const TITULO_MAX = 100;
const OPINION_MIN = 10;
const OPINION_MAX = 1000;

interface Props {
  productoId: number;
  /** La propia para editarla, o null para escribir una nueva */
  propia: ResenaApi | null;
  /** Al abrirlo con un botón, el foco va a la calificación (con #tu-opinion solo se muestra) */
  enfocar: boolean;
  onGuardada: (resena: ResenaApi) => void;
  onCancelar: () => void;
}

export function FormularioOpinion({ productoId, propia, enfocar, onGuardada, onCancelar }: Props) {
  const id = useId();
  const estrellas = useRef<HTMLDivElement>(null);
  const opinion = useRef<HTMLTextAreaElement>(null);
  const [rating, setRating] = useState(propia?.rating ?? 0);
  const [titulo, setTitulo] = useState(() => legible(propia?.titulo));
  const [comentario, setComentario] = useState(() => legible(propia?.comentario));
  const [intento, setIntento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);

  const enfocarEstrellas = () =>
    estrellas.current?.querySelector<HTMLButtonElement>('[role="radio"][tabindex="0"]')?.focus({ preventScroll: true });

  // Al abrir (no cambia mientras está abierto)
  useEffect(() => {
    if (enfocar) {
      estrellas.current?.querySelector<HTMLButtonElement>('[role="radio"][tabindex="0"]')?.focus({ preventScroll: true });
    }
  }, [enfocar]);

  const largo = comentario.trim().length;
  const errorRating = intento && rating === 0 ? 'Elige de 1 a 5 estrellas.' : null;
  const errorOpinion =
    intento && largo < OPINION_MIN ? `Escribe al menos ${OPINION_MIN} caracteres (llevas ${largo}).` : null;

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (enviando) return;
    setIntento(true);
    if (rating === 0) {
      enfocarEstrellas();
      return;
    }
    if (largo < OPINION_MIN) {
      opinion.current?.focus();
      return;
    }
    setEnviando(true);
    setErrorServidor(null);
    try {
      const { resena } = await guardarResena({ id: propia?.id ?? null, producto_id: productoId, rating, titulo, comentario });
      onGuardada(resena);
    } catch (error) {
      setErrorServidor(mensajeError(error));
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} noValidate className={`${TARJETA} space-y-5 p-4 sm:p-6`}>
      <div>
        <p className={ETIQUETA_CAMPO}>Tu calificación</p>
        <div ref={estrellas} className="-ml-2.5">
          <SelectorEstrellas valor={rating} onCambio={setRating} etiqueta="Tu calificación" />
        </div>
        {errorRating && (
          <p role="alert" className={ERROR_CAMPO}>
            {errorRating}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${id}-titulo`} className={ETIQUETA_CAMPO}>
          Título <span className="font-normal text-gray-500">(opcional)</span>
        </label>
        <input
          id={`${id}-titulo`}
          type="text"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          maxLength={TITULO_MAX}
          autoComplete="off"
          placeholder="Lo resumes en una frase"
          className={CAMPO}
        />
      </div>

      <div>
        <label htmlFor={`${id}-opinion`} className={ETIQUETA_CAMPO}>
          Tu opinión
        </label>
        <textarea
          ref={opinion}
          id={`${id}-opinion`}
          rows={5}
          value={comentario}
          onChange={(e) => setComentario(e.target.value)}
          maxLength={OPINION_MAX}
          placeholder="¿Qué te gustó? ¿Cómo estuvo el sabor y la presentación?"
          aria-invalid={errorOpinion !== null}
          aria-describedby={`${id}-ayuda${errorOpinion ? ` ${id}-error` : ''}`}
          className={`${CAMPO_AREA} resize-y ${errorOpinion ? CAMPO_ERROR : ''}`}
        />
        <div className="mt-1 flex justify-between gap-3 text-[12px] text-gray-500">
          <span id={`${id}-ayuda`}>
            De {OPINION_MIN} a {OPINION_MAX} caracteres.
          </span>
          <span aria-hidden="true" className="tabular-nums">
            {comentario.length}/{OPINION_MAX}
          </span>
        </div>
        {errorOpinion && (
          <p id={`${id}-error`} className={ERROR_CAMPO}>
            {errorOpinion}
          </p>
        )}
      </div>

      <p className="text-[13px] text-gray-600">
        Las opiniones de 4 y 5 estrellas se publican al momento; las demás las revisa el equipo antes de publicarse.
      </p>

      {errorServidor && (
        <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[14px] text-red-800 ring-1 ring-red-200">
          {errorServidor}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <BotonMovimiento variante="fantasma" onClick={onCancelar} disabled={enviando}>
          Cancelar
        </BotonMovimiento>
        <BotonMovimiento type="submit" cargando={enviando}>
          {propia ? 'Guardar cambios' : 'Enviar opinión'}
        </BotonMovimiento>
      </div>
    </form>
  );
}
