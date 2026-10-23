import { memo, useId, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Heart, MessageCircle } from 'lucide-react';
import { NumeroAnimado } from '../movimiento/NumeroAnimado';
import { PRESIONABLE, TARJETA } from '../movimiento/clases';
import { RESORTE } from '../movimiento/tokens';
import { esRespuestaEncolada } from '../../pwa/protocolo';
import type { RespuestaEncolada } from '../../pwa/protocolo';
import { ErrorFeed, mensajeErrorFeed, pedirFeed } from './api';
import type { PublicacionFeed, RespuestaCorazon } from './tipos';
import type { Avisar, CambioPublicacion } from './estado';
import AvatarMarca from './AvatarMarca';
import MediosPublicacion from './MediosPublicacion';
import ComentariosPublicacion from './ComentariosPublicacion';
import { fechaCompleta, haceCuanto, recortarTexto } from './formatos';

// Tarjeta de una publicación del feed: la marca y hace cuánto, el texto
// (con "Ver más" si es largo), las fotos o videos, el corazón "Me encanta" y
// los comentarios. Sin onActualizar queda de solo lectura, tal cual se ve
// (la usa la vista previa del personal, fuera del layout del cliente: nada
// aquí depende de él). Al tocar «Me encanta» el corazón hace «pop» con un
// resorte y los conteos ruedan con NumeroAnimado.

/** Vueltas máximas para alcanzar el último toque si la persona cambia de idea mientras se guarda */
const MAX_SINCRONIAS = 4;

function TextoPublicacion({ texto }: { texto: string }) {
  const [completo, setCompleto] = useState(false);
  const recorte = useMemo(() => recortarTexto(texto), [texto]);
  // El botón es el mismo elemento al alternar: el foco del teclado no se pierde
  return (
    <p className="whitespace-pre-line px-4 pt-3 text-[15px] leading-relaxed text-gray-800 [overflow-wrap:anywhere]">
      {recorte && !completo ? recorte : texto}
      {recorte && (
        <>
          {!completo && '… '}
          <button
            type="button"
            aria-expanded={completo}
            onClick={() => setCompleto((valor) => !valor)}
            className={`font-semibold text-gray-600 hover:text-gray-900 hover:underline ${completo ? 'ml-1' : ''}`}
          >
            {completo ? 'Ver menos' : 'Ver más'}
          </button>
        </>
      )}
    </p>
  );
}

interface Props {
  publicacion: PublicacionFeed;
  /** Lugar en el feed (aria-posinset) */
  posicion?: number;
  /** Sin estas funciones la tarjeta es de solo lectura (vista previa) */
  onActualizar?: (id: number, cambio: CambioPublicacion) => void;
  /** La publicación ya no existe (la eliminó el personal): sale del feed */
  onQuitar?: (id: number) => void;
  onAviso?: Avisar;
}

function TarjetaPublicacion({ publicacion, posicion, onActualizar, onQuitar, onAviso }: Props) {
  const idAutor = useId();
  // El nombre de la tarjeta para el lector de pantalla lleva también hace
  // cuánto: todas son de la marca y así se distinguen al recorrer el feed
  const idCuando = useId();
  const cajaRef = useRef<HTMLTextAreaElement>(null);
  const { id, texto, medios, created_at: creada, corazones, me_encanta: meEncanta, total_comentarios: totalComentarios } =
    publicacion;

  // Corazón optimista: cambia al instante y se guarda atrás. Si la persona
  // toca varias veces seguidas, al final se guarda su último toque; si falla,
  // vuelve a como estaba en el servidor. Sin conexión, el service worker deja
  // el toque en la cola (202 con `encolado`, Diseno_PWA.md §2.7): ese estado
  // cuenta como confirmado con el conteo optimista y el ciclo termina; solo
  // si la persona volvió a tocar mientras tanto, ese toque también va a la
  // cola, detrás, para que el servidor quede con el último.
  const servidor = useRef({ me_encanta: meEncanta, corazones });
  const deseado = useRef(meEncanta);
  const enVuelo = useRef(false);
  // Toques de la persona: solo ellos hacen «pop» (no el corazón que ya venía lleno)
  const [toques, setToques] = useState(0);

  const sincronizarCorazon = async () => {
    if (!onActualizar || enVuelo.current) return;
    enVuelo.current = true;
    try {
      for (let vuelta = 0; vuelta < MAX_SINCRONIAS && deseado.current !== servidor.current.me_encanta; vuelta += 1) {
        const pedido = deseado.current;
        const respuesta = await pedirFeed<RespuestaCorazon | RespuestaEncolada>(`/${id}/corazon`, {
          metodo: pedido ? 'PUT' : 'DELETE',
        });
        if (esRespuestaEncolada(respuesta)) {
          const enCola = respuesta.me_encanta ?? pedido;
          const { me_encanta: previo, corazones: base } = servidor.current;
          const diferencia = enCola === previo ? 0 : enCola ? 1 : -1;
          servidor.current = { me_encanta: enCola, corazones: Math.max(0, base + diferencia) };
        } else {
          servidor.current = { me_encanta: respuesta.me_encanta, corazones: respuesta.corazones };
        }
      }
      // El conteo exacto del servidor (pudo cambiar por otras personas)
      deseado.current = servidor.current.me_encanta;
      const confirmado = servidor.current;
      onActualizar(id, () => confirmado);
    } catch (error) {
      deseado.current = servidor.current.me_encanta;
      const previo = servidor.current;
      onActualizar(id, () => previo);
      if (error instanceof ErrorFeed && error.status === 404) {
        onAviso?.('Esta publicación ya no está disponible.', 'error');
        onQuitar?.(id);
      } else {
        onAviso?.(mensajeErrorFeed(error), 'error');
      }
    } finally {
      enVuelo.current = false;
    }
  };

  const alternarCorazon = () => {
    if (!onActualizar) return;
    deseado.current = !deseado.current;
    const { me_encanta: confirmado, corazones: base } = servidor.current;
    const diferencia = deseado.current === confirmado ? 0 : deseado.current ? 1 : -1;
    const optimista = { me_encanta: deseado.current, corazones: Math.max(0, base + diferencia) };
    setToques((n) => n + 1);
    onActualizar(id, () => optimista);
    void sincronizarCorazon();
  };

  const interactiva = onActualizar !== undefined;

  return (
    <article
      aria-labelledby={`${idAutor} ${idCuando}`}
      aria-posinset={posicion}
      aria-setsize={posicion === undefined ? undefined : -1}
      className={`overflow-hidden ${TARJETA}`}
    >
      <header className="flex items-center gap-3 px-4 pt-4">
        <AvatarMarca />
        <div className="min-w-0">
          <h3 id={idAutor} className="font-semibold leading-tight text-gray-900">
            {publicacion.autor.nombre}
          </h3>
          <p id={idCuando} className="text-xs text-gray-500">
            <time dateTime={creada} title={fechaCompleta(creada)}>
              {haceCuanto(creada)}
            </time>
            {publicacion.editada && <span> · editada</span>}
          </p>
        </div>
      </header>

      {texto && <TextoPublicacion texto={texto} />}

      {medios.length > 0 && (
        <div className="mt-3">
          <MediosPublicacion medios={medios} />
        </div>
      )}

      {corazones > 0 && (
        <p className="flex items-center gap-1.5 px-4 pt-3 text-sm text-gray-600">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500" aria-hidden="true">
            <Heart size={11} className="fill-white text-white" />
          </span>
          <span>
            A <NumeroAnimado valor={corazones} /> {corazones === 1 ? 'persona le encanta' : 'personas les encanta'}
          </span>
        </p>
      )}

      <div className="mx-3 mt-3 grid grid-cols-2 gap-1 border-t border-gray-100 py-1">
        <button
          type="button"
          aria-pressed={meEncanta}
          disabled={!interactiva}
          onClick={alternarCorazon}
          className={`flex items-center justify-center gap-2 rounded-xl py-2 text-sm font-semibold disabled:cursor-default ${PRESIONABLE} ${
            meEncanta ? 'text-rose-600 hover:bg-rose-50' : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          <motion.span
            key={`${meEncanta ? 'lleno' : 'vacio'}-${toques}`}
            aria-hidden="true"
            className="inline-flex"
            initial={meEncanta && toques > 0 ? { scale: 0.55 } : false}
            animate={{ scale: 1 }}
            transition={RESORTE.rebote}
          >
            <Heart size={20} className={meEncanta ? 'fill-rose-500 text-rose-500' : 'text-gray-500'} />
          </motion.span>
          Me encanta
        </button>
        <button
          type="button"
          disabled={!interactiva}
          onClick={() => cajaRef.current?.focus()}
          aria-label={totalComentarios > 0 ? `Comentar (${totalComentarios} ${totalComentarios === 1 ? 'comentario' : 'comentarios'})` : 'Comentar'}
          className={`flex items-center justify-center gap-2 rounded-xl py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:cursor-default ${PRESIONABLE}`}
        >
          <MessageCircle size={20} aria-hidden="true" className="text-gray-500" />
          Comentar
          {totalComentarios > 0 && (
            <NumeroAnimado
              valor={totalComentarios}
              className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600"
            />
          )}
        </button>
      </div>

      {interactiva && onAviso && (
        <ComentariosPublicacion publicacion={publicacion} cajaRef={cajaRef} onActualizar={onActualizar} onAviso={onAviso} />
      )}
    </article>
  );
}

export default memo(TarjetaPublicacion);
