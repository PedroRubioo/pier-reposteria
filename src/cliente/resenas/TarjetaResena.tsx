import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { BadgeCheck, ChevronDown, PencilLine } from 'lucide-react';
import type { EstadoResena } from '../api/tipos';
import { Estrellas } from '../componentes/Estrellas';
import { FotoProducto } from '../componentes/FotoProducto';
import { InsigniaEstado } from '../componentes/InsigniaEstado';
import { Aparecer } from '../movimiento/Aparecer';
import { PRESIONABLE, TARJETA, TITULO_TARJETA } from '../movimiento/clases';
import { Desplegable } from '../movimiento/Desplegable';
import { DURACION, RESORTE } from '../movimiento/tokens';
import type { TonoEstado } from '../utilidades/estadosPedido';
import { fechaCorta, legible } from '../utilidades/texto';

// Una opinión del cliente en «Mis opiniones» (Diseno_Panel_Cliente.md
// §4.10): foto, producto (enlace), estrellas, estado, fecha, título y
// opinión (3 renglones + «Ver completa»), la respuesta de Pier, el motivo si
// no se publicó, cuántos la marcaron útil, compra verificada y «Editar», que
// lleva al formulario del detalle del producto (#tu-opinion).

/** Fila de GET /api/resenas/mis-resenas: r.* + producto_nombre y producto_imagen */
export interface MiResena {
  id: number;
  producto_id: number;
  rating: number;
  titulo: string | null;
  comentario: string;
  respuesta_negocio: string | null;
  estado: EstadoResena;
  motivo_rechazo: string | null;
  verificada: boolean;
  util_count: number;
  created_at: string;
  updated_at: string;
  producto_nombre: string;
  producto_imagen: string | null;
}

const ESTADOS: Record<EstadoResena, { texto: string; tono: TonoEstado }> = {
  aprobada: { texto: 'Publicada', tono: 'listo' },
  pendiente: { texto: 'En revisión', tono: 'curso' },
  rechazada: { texto: 'No publicada', tono: 'problema' },
};

export function TarjetaResena({ resena }: { resena: MiResena }) {
  const idTexto = useId();
  const nombre = legible(resena.producto_nombre);
  const titulo = legible(resena.titulo);
  const comentario = legible(resena.comentario);
  const respuesta = legible(resena.respuesta_negocio);
  const motivo = legible(resena.motivo_rechazo);
  const estado = ESTADOS[resena.estado] ?? ESTADOS.pendiente;
  const enlace = `/cliente/producto/${resena.producto_id}`;
  const utiles = resena.util_count;
  const margenTexto = titulo ? 'mt-1' : 'mt-3';

  // El texto completo entra con Desplegable. Al cerrarlo, el resumen de 3
  // renglones vuelve cuando el completo terminó de salir (nunca se ven los dos)
  const [completa, setCompleta] = useState(false);
  const [resumen, setResumen] = useState(true);
  const [reaparece, setReaparece] = useState(false);
  const [cortado, setCortado] = useState(false);
  const resumenRef = useRef<HTMLParagraphElement>(null);
  const temporizador = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(temporizador.current), []);

  // ¿El resumen corta el texto? Se mide con el ancho real (cambia al girar el teléfono)
  useEffect(() => {
    const parrafo = resumenRef.current;
    if (!parrafo) return;
    const medir = () => {
      if (parrafo.clientHeight > 0) setCortado(parrafo.scrollHeight > parrafo.clientHeight + 1);
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(parrafo);
    return () => observador.disconnect();
  }, [resumen, comentario]);

  const alternar = () => {
    window.clearTimeout(temporizador.current);
    if (completa) {
      setCompleta(false);
      temporizador.current = window.setTimeout(() => {
        setReaparece(true);
        setResumen(true);
      }, DURACION.corta * 1000);
    } else {
      setResumen(false);
      setCompleta(true);
    }
  };

  const parrafoResumen = (
    <p ref={resumenRef} className={`line-clamp-3 whitespace-pre-line break-words text-[15px] text-gray-700 ${margenTexto}`}>
      {comentario}
    </p>
  );

  return (
    <article className={`${TARJETA} p-4 sm:p-5`}>
      <div className="flex gap-3 sm:gap-4">
        <FotoProducto url={resena.producto_imagen} nombre={nombre} tamanos="64px" compacta className="h-16 w-16 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <h3 className={`${TITULO_TARJETA} min-w-0 break-words`}>
              <Link to={enlace} className="rounded-sm hover:text-pier-verde-oscuro hover:underline">
                {nombre}
              </Link>
            </h3>
            <InsigniaEstado tono={estado.tono} texto={estado.texto} />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-gray-500">
            <Estrellas valor={resena.rating} tamano={15} animar />
            <span aria-hidden="true">·</span>
            <time dateTime={resena.created_at}>{fechaCorta(resena.created_at)}</time>
          </div>
          {resena.verificada && (
            <p className="mt-1 flex items-center gap-1 text-[13px] text-gray-600">
              <BadgeCheck size={14} aria-hidden="true" className="text-gray-500" />
              Compra verificada
            </p>
          )}
        </div>
      </div>

      {titulo && <p className="mt-3 break-words text-[15px] font-semibold text-gray-900">{titulo}</p>}
      {resumen &&
        (reaparece ? (
          <Aparecer alMontar distancia={4}>
            {parrafoResumen}
          </Aparecer>
        ) : (
          parrafoResumen
        ))}
      <Desplegable abierto={completa} id={idTexto}>
        <p className={`whitespace-pre-line break-words text-[15px] text-gray-700 ${margenTexto}`}>{comentario}</p>
      </Desplegable>
      {(cortado || completa) && (
        <button
          type="button"
          onClick={alternar}
          aria-expanded={completa}
          aria-controls={idTexto}
          className={`-ml-2 mt-1 inline-flex h-9 items-center gap-1 rounded-lg px-2 text-[14px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
        >
          {completa ? 'Ver menos' : 'Ver completa'}
          <motion.span aria-hidden="true" className="inline-flex" initial={false} animate={{ rotate: completa ? 180 : 0 }} transition={RESORTE.ui}>
            <ChevronDown size={16} />
          </motion.span>
        </button>
      )}

      {resena.estado === 'pendiente' && (
        <p className="mt-3 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[14px] text-gray-800 ring-1 ring-amber-200">
          {resena.rating <= 3
            ? 'Las opiniones de 1 a 3 estrellas las revisa el equipo antes de publicarse.'
            : 'El equipo la revisa antes de publicarla.'}
        </p>
      )}
      {resena.estado === 'rechazada' && (
        <div className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 ring-1 ring-red-200">
          <p className="text-[13px] font-semibold text-red-800">Motivo</p>
          <p className="mt-0.5 break-words text-[14px] text-gray-800">{motivo || 'El equipo no dejó un motivo.'}</p>
        </div>
      )}
      {respuesta && (
        <div className="mt-3 rounded-xl bg-pier-arena px-3.5 py-3">
          <p className="text-[13px] font-semibold text-pier-verde-oscuro">Respuesta de Pier</p>
          <p className="mt-0.5 whitespace-pre-line break-words text-[14px] text-gray-800">{respuesta}</p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-gray-100 pt-2">
        {utiles > 0 && (
          <p className="text-[13px] text-gray-600">
            {utiles} {utiles === 1 ? 'persona la marcó útil' : 'personas la marcaron útil'}
          </p>
        )}
        <Link
          to={`${enlace}#tu-opinion`}
          className={`-mr-2 ml-auto inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-[14px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
        >
          <PencilLine size={16} aria-hidden="true" />
          Editar
          <span className="sr-only"> tu opinión de {nombre}</span>
        </Link>
      </div>
    </article>
  );
}
