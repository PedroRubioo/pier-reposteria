import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { BadgeCheck, Eye, EyeOff, Loader2, MessagesSquare, RefreshCw, Send } from 'lucide-react';
import { mensajeErrorFeed } from '../../../cliente/feed/api';
import AvatarMarca from '../../../cliente/feed/AvatarMarca';
import type { ComentarioAdmin, PublicacionAdmin } from '../../../cliente/feed/tipos';
import { cambiarOcultoComentario, comentariosDePublicacion, responderComoPier } from './apiPublicaciones';
import { MAX_RESPUESTA, contarCaracteres } from './archivos';
import { BOTON_ACCION, BOTON_PRIMARIO, BOTON_SECUNDARIO, claseEntrada } from './estilos';
import { extracto, fechaHora, haceCuanto, iniciales, plural } from './formato';
import Modal from './Modal';
import type { MostrarAviso } from './useAvisos';

interface ModalModeracionProps {
  publicacion: PublicacionAdmin;
  onCerrar: () => void;
  avisar: MostrarAviso;
  /** Se ocultó, mostró o respondió algo: la lista debe refrescar sus métricas */
  onCambio: () => void;
}

/** Quién ocultó el comentario y por qué, en palabras */
const motivoOculto = (comentario: ComentarioAdmin): string => {
  if (comentario.oculto_motivo === 'autor') return comentario.autor.es_tuyo ? 'Lo ocultaste tú' : 'Lo borró quien lo escribió';
  if (comentario.oculto_motivo === 'moderacion') return `Lo ocultó ${comentario.oculto_por_nombre ?? 'el personal'} (moderación)`;
  return 'Oculto';
};

/** Avatar de quien comenta (decorativo: el nombre va escrito al lado) */
const Avatar = ({ comentario }: { comentario: ComentarioAdmin }) => {
  if (comentario.es_oficial) return <AvatarMarca chico />;
  if (comentario.autor.avatar_url) {
    return <img src={comentario.autor.avatar_url} alt="" loading="lazy" className="h-8 w-8 flex-shrink-0 rounded-full bg-gray-100 object-cover" />;
  }
  return (
    <span aria-hidden="true" className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-pier-arena text-[11px] font-bold text-pier-verde-oscuro">
      {iniciales(comentario.autor_completo || comentario.autor.nombre)}
    </span>
  );
};

interface FilaComentarioProps {
  comentario: ComentarioAdmin;
  ocupado: boolean;
  onCambiarOculto: (oculto: boolean) => void;
}

const FilaComentario = ({ comentario, ocupado, onCambiarOculto }: FilaComentarioProps) => {
  const nombre = comentario.es_oficial ? 'Pier Repostería' : comentario.autor_completo || comentario.autor.nombre;
  // Lo que borró su autor se respeta: solo esa misma persona puede volver a mostrarlo
  const puedeMostrar = comentario.oculto && (comentario.oculto_motivo !== 'autor' || comentario.autor.es_tuyo);
  const conAccion = !comentario.oculto || puedeMostrar;

  return (
    <li
      data-comentario={comentario.id}
      className={`rounded-xl border p-3 ${
        comentario.oculto
          ? 'border-dashed border-gray-300 bg-gray-50'
          : comentario.es_oficial
            ? 'border-pier-verde/25 bg-pier-verde/5'
            : 'border-gray-100 bg-white'
      }`}
    >
      <div className="flex items-start gap-3">
        <Avatar comentario={comentario} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <p className="text-sm font-semibold text-gray-800">{nombre}</p>
            {comentario.es_oficial && (
              <span className="inline-flex items-center gap-1 rounded-full bg-pier-verde/10 px-2 py-0.5 text-[11px] font-semibold text-pier-verde-oscuro">
                <BadgeCheck size={12} aria-hidden="true" /> Respuesta oficial
              </span>
            )}
            <time dateTime={comentario.created_at} title={fechaHora(comentario.created_at)} className="text-xs text-gray-400">
              {haceCuanto(comentario.created_at)}
            </time>
          </div>
          {/* El cliente aparece en el inicio solo con nombre e inicial; el personal ve el nombre completo */}
          {!comentario.es_oficial && comentario.autor_completo && comentario.autor_completo !== comentario.autor.nombre && (
            <p className="text-xs text-gray-400">En el inicio aparece como «{comentario.autor.nombre}»</p>
          )}
          {comentario.es_oficial && comentario.autor_completo && comentario.autor_completo !== 'Pier Repostería' && (
            <p className="text-xs text-gray-400">Respondió {comentario.autor_completo}</p>
          )}
          <p className={`mt-1 whitespace-pre-line break-words text-sm ${comentario.oculto ? 'text-gray-500' : 'text-gray-700'}`}>
            {comentario.texto}
          </p>
          {comentario.oculto && (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
              <EyeOff size={13} aria-hidden="true" /> {motivoOculto(comentario)}
            </p>
          )}
        </div>
        {conAccion && (
          <button
            type="button"
            onClick={() => onCambiarOculto(!comentario.oculto)}
            disabled={ocupado}
            aria-label={comentario.oculto ? `Volver a mostrar el comentario de ${nombre}` : `Ocultar el comentario de ${nombre}`}
            className={`${BOTON_ACCION} flex-shrink-0`}
          >
            {ocupado ? (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            ) : comentario.oculto ? (
              <Eye size={14} aria-hidden="true" />
            ) : (
              <EyeOff size={14} aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{comentario.oculto ? 'Mostrar' : 'Ocultar'}</span>
          </button>
        )}
      </div>
    </li>
  );
};

// Moderación de una publicación: todos sus comentarios (también los
// ocultos, con quién los ocultó y por qué), ocultar y volver a mostrar, y
// responder como Pier Repostería.
const ModalModeracion = ({ publicacion, onCerrar, avisar, onCambio }: ModalModeracionProps) => {
  const [comentarios, setComentarios] = useState<ComentarioAdmin[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enProceso, setEnProceso] = useState<ReadonlySet<number>>(new Set());
  const [respuesta, setRespuesta] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [errorRespuesta, setErrorRespuesta] = useState<string | null>(null);
  const idRespuesta = useId();
  const idContador = useId();
  const lista = useRef<HTMLUListElement>(null);
  const irAlFinal = useRef(false);
  const publicada = publicacion.estado === 'publicada';

  const cargar = useCallback(
    async (senal?: AbortSignal) => {
      try {
        const datos = await comentariosDePublicacion(publicacion.id, senal);
        setComentarios(datos.comentarios);
        setError(null);
      } catch (e) {
        if (senal?.aborted) return;
        setError(mensajeErrorFeed(e));
      } finally {
        if (!senal?.aborted) setCargando(false);
      }
    },
    [publicacion.id],
  );

  useEffect(() => {
    const control = new AbortController();
    void cargar(control.signal);
    return () => control.abort();
  }, [cargar]);

  // Tras responder, la respuesta (la más reciente) queda a la vista
  useEffect(() => {
    if (!irAlFinal.current) return;
    irAlFinal.current = false;
    lista.current?.lastElementChild?.scrollIntoView({ block: 'nearest' });
  }, [comentarios]);

  const reintentar = () => {
    setCargando(true);
    setError(null);
    void cargar();
  };

  const cambiarOculto = async (comentario: ComentarioAdmin, oculto: boolean) => {
    setEnProceso((actual) => new Set(actual).add(comentario.id));
    try {
      const datos = await cambiarOcultoComentario(comentario.id, oculto);
      setComentarios((actual) => actual.map((c) => (c.id === datos.comentario.id ? datos.comentario : c)));
      avisar(oculto ? 'Comentario oculto: los clientes ya no lo ven.' : 'El comentario se volvió a mostrar en el inicio.', 'exito');
      onCambio();
    } catch (e) {
      avisar(mensajeErrorFeed(e), 'error');
    } finally {
      setEnProceso((actual) => {
        const siguiente = new Set(actual);
        siguiente.delete(comentario.id);
        return siguiente;
      });
    }
  };

  const largoRespuesta = contarCaracteres(respuesta);
  const excedida = largoRespuesta > MAX_RESPUESTA;

  const responder = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const texto = respuesta.trim();
    if (!texto || excedida || enviando) return;
    setEnviando(true);
    setErrorRespuesta(null);
    try {
      await responderComoPier(publicacion.id, texto);
      setRespuesta('');
      avisar('Respuesta publicada como Pier Repostería.', 'exito');
      onCambio();
      irAlFinal.current = true;
      await cargar();
    } catch (e) {
      setErrorRespuesta(mensajeErrorFeed(e));
    } finally {
      setEnviando(false);
    }
  };

  const ocultos = comentarios.filter((c) => c.oculto).length;

  let cuerpo: ReactNode;
  if (cargando) {
    cuerpo = (
      <div role="status" aria-label="Cargando comentarios" className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-3" aria-hidden="true">
            <div className="h-9 w-9 flex-shrink-0 rounded-full esqueleto" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-40 esqueleto" />
              <div className="h-4 w-full esqueleto" />
            </div>
          </div>
        ))}
      </div>
    );
  } else if (error) {
    cuerpo = (
      <div role="alert" className="py-6 text-center">
        <p className="text-sm font-medium text-red-700">{error}</p>
        <button type="button" onClick={reintentar} className={`${BOTON_SECUNDARIO} mt-4`}>
          <RefreshCw size={16} aria-hidden="true" /> Reintentar
        </button>
      </div>
    );
  } else if (comentarios.length === 0) {
    cuerpo = (
      <div className="py-8 text-center">
        <MessagesSquare size={36} className="mx-auto text-gray-300" aria-hidden="true" />
        <p className="mt-2 text-sm font-medium text-gray-600">Aún no hay comentarios</p>
        {publicada && <p className="mt-1 text-xs text-gray-400">Puedes escribir el primero como Pier Repostería.</p>}
      </div>
    );
  } else {
    cuerpo = (
      <>
        <p className="mb-3 text-xs text-gray-500">
          {plural(comentarios.length, 'comentario', 'comentarios')}
          {ocultos > 0 && ` · ${plural(ocultos, 'oculto', 'ocultos')}`}. Los ocultos solo los ve el personal.
        </p>
        <ul ref={lista} className="space-y-2.5">
          {comentarios.map((comentario) => (
            <FilaComentario
              key={comentario.id}
              comentario={comentario}
              ocupado={enProceso.has(comentario.id)}
              onCambiarOculto={(oculto) => void cambiarOculto(comentario, oculto)}
            />
          ))}
        </ul>
      </>
    );
  }

  // Compacto: en el teléfono el pie no debe comerse la lista de comentarios
  const pie = publicada ? (
    <form onSubmit={responder} className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <label htmlFor={idRespuesta} className="text-sm font-semibold text-gray-700">
          Responder como Pier Repostería
        </label>
        <span id={idContador} className={`text-xs tabular-nums ${excedida ? 'font-semibold text-red-600' : 'text-gray-400'}`}>
          {largoRespuesta.toLocaleString('es-MX')} / {MAX_RESPUESTA.toLocaleString('es-MX')} caracteres
        </span>
      </div>
      <textarea
        id={idRespuesta}
        value={respuesta}
        onChange={(evento) => setRespuesta(evento.target.value)}
        rows={2}
        disabled={enviando}
        aria-invalid={excedida || undefined}
        aria-describedby={errorRespuesta ? `${idContador} ${idRespuesta}-error` : idContador}
        placeholder="Escribe una respuesta amable; la verán todos los clientes"
        className={`${claseEntrada(excedida)} resize-none`}
      />
      {errorRespuesta && (
        <p id={`${idRespuesta}-error`} role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
          {errorRespuesta}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
        <button type="button" onClick={onCerrar} disabled={enviando} className={BOTON_SECUNDARIO}>
          Cerrar
        </button>
        <button type="submit" disabled={enviando || respuesta.trim().length === 0 || excedida} className={BOTON_PRIMARIO}>
          {enviando ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}
          {enviando ? 'Enviando…' : 'Responder'}
        </button>
      </div>
    </form>
  ) : (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-gray-500">La publicación está eliminada: ya nadie la ve, así que no se puede responder.</p>
      <button type="button" onClick={onCerrar} className={BOTON_SECUNDARIO}>
        Cerrar
      </button>
    </div>
  );

  return (
    <Modal
      titulo="Comentarios de la publicación"
      icono={MessagesSquare}
      ancho="amplio"
      descripcion={
        <>
          <span className="font-medium text-gray-600">{extracto(publicacion.texto) || 'Publicación solo con fotos o videos'}</span>
          <span className="block text-xs text-gray-400">Publicada el {fechaHora(publicacion.created_at)}</span>
        </>
      }
      pie={pie}
      onCerrar={onCerrar}
      bloqueado={enviando}
    >
      {cuerpo}
    </Modal>
  );
};

export default ModalModeracion;
