import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent, RefObject } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BadgeCheck, Clock, Loader2, SendHorizontal } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { escucharEnviosCompletados } from '../../pwa/estadoPwa';
import { esRespuestaEncolada } from '../../pwa/protocolo';
import type { RespuestaEncolada } from '../../pwa/protocolo';
import { PRESIONABLE } from '../movimiento/clases';
import { CURVA, DURACION } from '../movimiento/tokens';
import { ErrorFeed, mensajeErrorFeed, pedirFeed } from './api';
import type { Comentario, PublicacionFeed, RespuestaComentario, RespuestaComentarios } from './tipos';
import { unirSinRepetir } from './estado';
import type { Avisar, CambioPublicacion } from './estado';
import AvatarMarca from './AvatarMarca';
import DialogoConfirmacion from './DialogoConfirmacion';
import { fechaCompleta, haceCuanto, iniciales } from './formatos';

// Comentarios de una publicación: se ven los 2 más recientes y "Ver los N
// comentarios" despliega el resto por páginas, desde el más antiguo. Mientras
// falten páginas, los recientes siguen al final, después del botón "Ver
// más", como en Facebook. Las respuestas oficiales (del personal) salen
// resaltadas como "Pier Repostería" y en los comentarios propios aparece
// "Eliminar" con confirmación. Un comentario nuevo entra subiendo 6 px y uno
// eliminado sale desvaneciéndose; los que ya estaban al montar no se animan.
// Sin conexión, el comentario queda en la cola del service worker (202 con
// `encolado`, Diseno_PWA.md §2.7): se ve al final como «Pendiente de enviar»
// mientras la pantalla siga abierta y, cuando sale de la cola, se vuelven a
// pedir los comentarios para pintar el publicado.

const MAX_COMENTARIO = 1000;
/** Desde aquí el contador avisa que ya casi no cabe más */
const AVISO_CONTADOR = 900;
const COMENTARIOS_POR_PAGINA = 20;
/** Lo más que acepta el servidor por página: al traer los nuevos tras un envío de la cola */
const MAXIMO_POR_PAGINA = 50;
/** Alto máximo de la caja antes de que tenga su propio scroll */
const ALTO_MAXIMO_CAJA = 160;

/** Comentario que quedó en la cola sin conexión: solo existe en esta pantalla */
interface ComentarioPendiente {
  /** id_envio del 202: con él se sabe cuándo salió de la cola */
  idEnvio: string;
  texto: string;
}

/** a va después de b en el orden del servidor (created_at y, si empatan, id) */
function esPosterior(a: Comentario, b: Comentario): boolean {
  const tiempoA = Date.parse(a.created_at);
  const tiempoB = Date.parse(b.created_at);
  return tiempoA > tiempoB || (tiempoA === tiempoB && a.id > b.id);
}

/** «Carla C.»: como verán los demás el comentario (nombreCorto de utils/publicaciones.js del servidor) */
function nombreParaComentario(nombre: string | undefined, apellido: string | undefined): string {
  const primero = (nombre ?? '').normalize('NFC').trim().split(/\s+/)[0] || 'Cliente';
  const inicial = Array.from((apellido ?? '').normalize('NFC').trim())[0];
  return inicial ? `${primero} ${inicial.toLocaleUpperCase('es-MX')}.` : primero;
}

// En computadora Enter publica (Shift+Enter hace salto de línea); en el
// teléfono Enter es salto de línea y se publica con el botón
const enterPublica = (): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia('(pointer: fine)').matches;

function AvatarPersona({ nombre, url }: { nombre: string; url: string | null | undefined }) {
  const [fallo, setFallo] = useState(false);
  if (url && !fallo) {
    return (
      <img
        src={url}
        alt=""
        width={32}
        height={32}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFallo(true)}
        className="h-8 w-8 shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pier-dorado-claro/60 text-[11px] font-bold text-pier-verde-oscuro"
    >
      {iniciales(nombre)}
    </span>
  );
}

function ItemComentario({ comentario, onEliminar }: { comentario: Comentario; onEliminar: (comentario: Comentario) => void }) {
  const { autor, es_oficial: oficial } = comentario;
  return (
    <motion.li
      className="flex gap-2.5"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0, transition: { duration: DURACION.media, ease: CURVA.entrada } }}
      exit={{ opacity: 0, transition: { duration: DURACION.corta, ease: CURVA.salida } }}
    >
      {oficial ? <AvatarMarca chico /> : <AvatarPersona nombre={autor.nombre} url={autor.avatar_url} />}
      <div className="min-w-0 flex-1">
        <div
          className={`inline-block max-w-full rounded-2xl px-3.5 py-2 ${
            oficial ? 'bg-pier-verde/10 ring-1 ring-pier-verde/25' : 'bg-gray-100'
          }`}
        >
          <p className="flex items-center gap-1 text-[13px] font-semibold leading-tight text-gray-900">
            <span className="truncate">{autor.nombre}</span>
            {oficial && <BadgeCheck size={15} className="shrink-0 text-pier-verde-oscuro" aria-hidden="true" />}
          </p>
          <p className="mt-0.5 whitespace-pre-line text-sm leading-snug text-gray-800 [overflow-wrap:anywhere]">
            {comentario.texto}
          </p>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 px-3 text-xs text-gray-500">
          <time dateTime={comentario.created_at} title={fechaCompleta(comentario.created_at)}>
            {haceCuanto(comentario.created_at)}
          </time>
          {oficial && <span className="font-semibold text-pier-verde-oscuro">Respuesta oficial</span>}
          {comentario.puede_borrar && (
            <button
              type="button"
              onClick={() => onEliminar(comentario)}
              aria-label="Eliminar tu comentario"
              className="font-semibold text-gray-600 hover:text-red-600 hover:underline"
            >
              Eliminar
            </button>
          )}
        </div>
      </div>
    </motion.li>
  );
}

/** El comentario en la cola: con el nombre y la foto de la sesión, el texto en gris y la etiqueta */
function ItemPendiente({ texto, nombre, avatarUrl }: { texto: string; nombre: string; avatarUrl: string | undefined }) {
  return (
    <motion.li
      className="flex gap-2.5"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0, transition: { duration: DURACION.media, ease: CURVA.entrada } }}
      exit={{ opacity: 0, transition: { duration: DURACION.corta, ease: CURVA.salida } }}
    >
      <AvatarPersona nombre={nombre} url={avatarUrl} />
      <div className="min-w-0 flex-1">
        <div className="inline-block max-w-full rounded-2xl border border-dashed border-gray-300 bg-gray-50 px-3.5 py-2">
          <p className="truncate text-[13px] font-semibold leading-tight text-gray-600">{nombre}</p>
          <p className="mt-0.5 whitespace-pre-line text-sm leading-snug text-gray-600 [overflow-wrap:anywhere]">{texto}</p>
        </div>
        <p className="mt-1 flex items-center gap-1 px-3 text-xs font-semibold text-gray-600">
          <Clock size={12} aria-hidden="true" className="shrink-0" />
          Pendiente de enviar
        </p>
      </div>
    </motion.li>
  );
}

interface Props {
  publicacion: PublicacionFeed;
  /** La caja de texto: el botón "Comentar" de la tarjeta la enfoca */
  cajaRef: RefObject<HTMLTextAreaElement | null>;
  onActualizar: (id: number, cambio: CambioPublicacion) => void;
  onAviso: Avisar;
}

export default function ComentariosPublicacion({ publicacion, cajaRef, onActualizar, onAviso }: Props) {
  const { user } = useAuth();
  const idCaja = useId();
  const idAyuda = useId();
  const { id, total_comentarios: total, comentarios_recientes: recientes } = publicacion;

  // null = sin desplegar: solo se ven los 2 recientes
  const [todos, setTodos] = useState<Comentario[] | null>(null);
  const [hayMas, setHayMas] = useState(false);
  const [cargandoLista, setCargandoLista] = useState(false);
  const [errorLista, setErrorLista] = useState<string | null>(null);

  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);

  const [porEliminar, setPorEliminar] = useState<Comentario | null>(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null);

  const [pendientes, setPendientes] = useState<ComentarioPendiente[]>([]);

  const listaRef = useRef<HTMLUListElement>(null);
  const enfocarLista = useRef(false);

  // La caja crece con el texto y vuelve a una línea al publicar
  useLayoutEffect(() => {
    const caja = cajaRef.current;
    if (!caja) return;
    caja.style.height = 'auto';
    caja.style.height = `${Math.min(caja.scrollHeight, ALTO_MAXIMO_CAJA)}px`;
  }, [texto, cajaRef]);

  // El botón que desplegó la lista desaparece al terminar: el foco pasa a la
  // lista en vez de perderse
  useEffect(() => {
    if (!enfocarLista.current || todos === null) return;
    enfocarLista.current = false;
    if (document.activeElement === null || document.activeElement === document.body) listaRef.current?.focus();
  }, [todos, hayMas]);

  const cargarComentarios = async () => {
    if (cargandoLista) return;
    setCargandoLista(true);
    setErrorLista(null);
    try {
      const parametros = new URLSearchParams({ limite: String(COMENTARIOS_POR_PAGINA) });
      const ultimo = todos?.at(-1);
      if (ultimo) parametros.set('despues_id', String(ultimo.id));
      const respuesta = await pedirFeed<RespuestaComentarios>(`/${id}/comentarios?${parametros.toString()}`);
      enfocarLista.current = true;
      setTodos((previos) => unirSinRepetir(previos ?? [], respuesta.comentarios));
      setHayMas(respuesta.hay_mas);
    } catch (error) {
      setErrorLista(mensajeErrorFeed(error));
    } finally {
      setCargandoLista(false);
    }
  };

  /**
   * Tras enviarse un pendiente: los comentarios posteriores al más reciente
   * que ya se tenía (entre ellos el publicado, ya con su id real)
   */
  const traerNuevos = async () => {
    const ultimo = recientes.at(-1);
    const parametros = new URLSearchParams({ limite: String(MAXIMO_POR_PAGINA) });
    if (ultimo) parametros.set('despues_id', String(ultimo.id));
    try {
      const { comentarios: nuevos } = await pedirFeed<RespuestaComentarios>(`/${id}/comentarios?${parametros.toString()}`);
      if (nuevos.length === 0) return;
      onActualizar(id, (p) => {
        // Solo los posteriores al más reciente que ya está: ninguno se cuenta dos veces
        const visto = p.comentarios_recientes.at(-1);
        const agregados = visto ? nuevos.filter((c) => esPosterior(c, visto)) : nuevos;
        if (agregados.length === 0) return {};
        return {
          total_comentarios: p.total_comentarios + agregados.length,
          comentarios_recientes: [...p.comentarios_recientes, ...agregados].slice(-2),
        };
      });
      if (!hayMas) setTodos((previos) => (previos ? unirSinRepetir(previos, nuevos) : previos));
    } catch {
      // Ya está en el servidor: si ahora no responde, se verá al volver a cargar el inicio
    }
  };

  // Al salir de la cola (enviado o rechazado; el rechazo lo explica el
  // indicador global) se piden los comentarios nuevos y, con la respuesta,
  // el pendiente se quita: el publicado ocupa su lugar sin un hueco en medio
  const traerNuevosRef = useRef(traerNuevos);
  const pendientesRef = useRef(pendientes);
  useEffect(() => {
    traerNuevosRef.current = traerNuevos;
    pendientesRef.current = pendientes;
  });
  const hayPendientes = pendientes.length > 0;
  useEffect(() => {
    if (!hayPendientes) return;
    return escucharEnviosCompletados((ids) => {
      const salieron = pendientesRef.current.filter((pendiente) => ids.includes(pendiente.idEnvio)).map((p) => p.idEnvio);
      if (salieron.length === 0) return;
      void traerNuevosRef.current().finally(() => {
        setPendientes((previos) => previos.filter((pendiente) => !salieron.includes(pendiente.idEnvio)));
      });
    });
  }, [hayPendientes]);

  const limpio = texto.trim();
  const puedePublicar = limpio.length > 0 && !enviando;

  const publicar = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!puedePublicar) return;
    setEnviando(true);
    setErrorEnvio(null);
    try {
      const respuesta = await pedirFeed<RespuestaComentario | RespuestaEncolada>(`/${id}/comentarios`, {
        metodo: 'POST',
        cuerpo: { texto: limpio },
      });
      setTexto('');
      if (esRespuestaEncolada(respuesta)) {
        const pendiente: ComentarioPendiente = { idEnvio: respuesta.id_envio, texto: limpio };
        setPendientes((previos) => [...previos, pendiente]);
        onAviso('Se publicará al volver la conexión', 'exito');
        return;
      }
      const { comentario } = respuesta;
      onActualizar(id, (p) => ({
        total_comentarios: p.total_comentarios + 1,
        comentarios_recientes: [...p.comentarios_recientes.filter((c) => c.id !== comentario.id), comentario].slice(-2),
      }));
      // Con la lista completa a la vista, el nuevo va al final; si aún
      // faltan páginas, se ve con los recientes
      if (!hayMas) setTodos((previos) => (previos ? unirSinRepetir(previos, [comentario]) : previos));
      onAviso('Tu comentario se publicó', 'exito');
    } catch (error) {
      setErrorEnvio(mensajeErrorFeed(error));
    } finally {
      setEnviando(false);
    }
  };

  const alTeclear = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing || !enterPublica()) return;
    e.preventDefault();
    void publicar();
  };

  const eliminar = async () => {
    if (!porEliminar) return;
    const idComentario = porEliminar.id;
    setEliminando(true);
    setErrorEliminar(null);
    try {
      await pedirFeed<{ success: true; message: string }>(`/comentarios/${idComentario}`, { metodo: 'DELETE' });
    } catch (error) {
      // Si ya no existía, el resultado es el mismo que eliminarlo
      if (!(error instanceof ErrorFeed && error.status === 404)) {
        setErrorEliminar(mensajeErrorFeed(error));
        setEliminando(false);
        return;
      }
    }
    onActualizar(id, (p) => ({
      total_comentarios: Math.max(0, p.total_comentarios - 1),
      comentarios_recientes: p.comentarios_recientes.filter((c) => c.id !== idComentario),
    }));
    setTodos((previos) => previos?.filter((c) => c.id !== idComentario) ?? null);
    setEliminando(false);
    setPorEliminar(null);
    onAviso('Comentario eliminado', 'exito');
  };

  const lista = todos ?? recientes;
  // Desplegados con páginas pendientes: los recientes van al final, tras "Ver más"
  const cola = todos && hayMas ? recientes.filter((c) => !todos.some((t) => t.id === c.id)) : [];
  const faltan = Math.max(0, total - lista.length - cola.length);
  const claseEnlace = 'text-sm font-semibold text-gray-600 hover:text-gray-900 hover:underline disabled:opacity-60';
  const nombrePropio = `${user?.nombre ?? ''} ${user?.apellido ?? ''}`.trim();
  const nombrePendiente = nombreParaComentario(user?.nombre, user?.apellido);

  return (
    <div className="space-y-3 border-t border-gray-100 px-4 pb-4 pt-3">
      {todos === null && total > recientes.length && (
        <button type="button" onClick={() => void cargarComentarios()} disabled={cargandoLista} className={claseEnlace}>
          {cargandoLista ? 'Cargando comentarios…' : `Ver los ${total} comentarios`}
        </button>
      )}

      {lista.length > 0 && (
        <ul ref={listaRef} tabIndex={-1} aria-label="Comentarios" className="space-y-3 rounded-xl outline-offset-4">
          <AnimatePresence initial={false}>
            {lista.map((comentario) => (
              <ItemComentario key={comentario.id} comentario={comentario} onEliminar={setPorEliminar} />
            ))}
          </AnimatePresence>
        </ul>
      )}

      {todos !== null && hayMas && (
        <button type="button" onClick={() => void cargarComentarios()} disabled={cargandoLista} className={claseEnlace}>
          {cargandoLista ? 'Cargando comentarios…' : `Ver más comentarios${faltan > 0 ? ` (${faltan})` : ''}`}
        </button>
      )}

      {cola.length > 0 && (
        <ul aria-label="Comentarios recientes" className="space-y-3">
          <AnimatePresence initial={false}>
            {cola.map((comentario) => (
              <ItemComentario key={comentario.id} comentario={comentario} onEliminar={setPorEliminar} />
            ))}
          </AnimatePresence>
        </ul>
      )}

      {pendientes.length > 0 && (
        <ul aria-label="Comentarios pendientes de enviar" className="space-y-3">
          <AnimatePresence initial={false}>
            {pendientes.map((pendiente) => (
              <ItemPendiente key={pendiente.idEnvio} texto={pendiente.texto} nombre={nombrePendiente} avatarUrl={user?.avatar_url} />
            ))}
          </AnimatePresence>
        </ul>
      )}

      {errorLista && (
        <p role="alert" className="text-sm text-red-600">
          {errorLista}{' '}
          <button type="button" onClick={() => void cargarComentarios()} className="font-semibold underline">
            Reintentar
          </button>
        </p>
      )}

      <form onSubmit={(e) => void publicar(e)} className="flex items-start gap-2.5">
        <AvatarPersona nombre={nombrePropio} url={user?.avatar_url} />
        <div className="min-w-0 flex-1">
          <div className="flex items-end gap-1 rounded-2xl bg-gray-100 pr-1.5 transition-shadow focus-within:bg-white focus-within:ring-2 focus-within:ring-pier-verde/40">
            <label htmlFor={idCaja} className="sr-only">
              Escribe un comentario
            </label>
            <textarea
              id={idCaja}
              ref={cajaRef}
              rows={1}
              value={texto}
              maxLength={MAX_COMENTARIO}
              onChange={(e) => {
                setTexto(e.target.value);
                if (errorEnvio) setErrorEnvio(null);
              }}
              onKeyDown={alTeclear}
              placeholder="Escribe un comentario…"
              aria-describedby={idAyuda}
              aria-invalid={errorEnvio ? true : undefined}
              className="block max-h-40 min-w-0 flex-1 resize-none bg-transparent px-3.5 py-2 text-sm leading-6 text-gray-800 placeholder:text-gray-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!puedePublicar}
              aria-label="Publicar comentario"
              className={`mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-pier-verde-oscuro hover:bg-pier-verde/10 disabled:text-gray-400 disabled:hover:bg-transparent ${PRESIONABLE}`}
            >
              {enviando ? (
                <Loader2 size={18} className="motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <SendHorizontal size={18} aria-hidden="true" />
              )}
            </button>
          </div>
          <div className="mt-1 flex items-start justify-between gap-3 px-3 text-xs">
            {errorEnvio ? (
              <p id={idAyuda} role="alert" className="text-red-600">
                {errorEnvio}
              </p>
            ) : (
              <p id={idAyuda} className="sr-only">
                Hasta {MAX_COMENTARIO} caracteres.
              </p>
            )}
            {texto.length > 0 && (
              <span
                aria-hidden="true"
                className={`ml-auto shrink-0 tabular-nums ${
                  texto.length >= MAX_COMENTARIO
                    ? 'font-semibold text-red-600'
                    : texto.length >= AVISO_CONTADOR
                      ? 'font-semibold text-amber-700'
                      : 'text-gray-500'
                }`}
              >
                {texto.length}/{MAX_COMENTARIO}
              </span>
            )}
          </div>
        </div>
      </form>

      <DialogoConfirmacion
        abierto={porEliminar !== null}
        titulo="¿Eliminar tu comentario?"
        descripcion="Dejará de verse en la publicación."
        textoConfirmar="Eliminar"
        procesando={eliminando}
        error={errorEliminar}
        onConfirmar={() => void eliminar()}
        onCancelar={() => {
          setPorEliminar(null);
          setErrorEliminar(null);
        }}
        focoAlternativo={cajaRef}
      />
    </div>
  );
}
