import { EyeOff, Film, Heart, Images, MessageCircle, MessagesSquare, Pencil, Trash2 } from 'lucide-react';
import { urlConAncho } from '../../../cliente/feed/api';
import type { PublicacionAdmin } from '../../../cliente/feed/tipos';
import { BOTON_ACCION, BOTON_ACCION_PELIGRO } from './estilos';
import { fechaHora, haceCuantoEnFrase, plural } from './formato';

interface TarjetaPublicacionAdminProps {
  publicacion: PublicacionAdmin;
  /** Es la que está abierta en el compositor */
  enEdicion: boolean;
  onModerar: () => void;
  onEditar: () => void;
  onEliminar: () => void;
}

/** Portada de la publicación en la lista: su primera foto (o el cuadro inicial del video) */
const Portada = ({ publicacion }: { publicacion: PublicacionAdmin }) => {
  const primero = publicacion.medios[0];
  if (!primero) return null;
  const imagen = primero.tipo === 'imagen' ? urlConAncho(primero.url, 480) : primero.poster_url;
  const extra = publicacion.medios.length - 1;
  return (
    <div className="relative aspect-video w-full flex-shrink-0 overflow-hidden rounded-xl bg-pier-arena sm:aspect-square sm:w-32">
      {imagen ? (
        <img src={imagen} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-pier-verde-oscuro/50">
          <Film size={28} aria-hidden="true" />
        </div>
      )}
      {primero.tipo === 'video' && (
        <span className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white">
          <Film size={13} aria-hidden="true" />
        </span>
      )}
      {extra > 0 && (
        <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-bold text-white">+{extra}</span>
      )}
    </div>
  );
};

// Una publicación en la lista del personal: portada, texto, quién y cuándo,
// métricas (corazones, comentarios, ocultos) y sus acciones.
const TarjetaPublicacionAdmin = ({ publicacion, enEdicion, onModerar, onEditar, onEliminar }: TarjetaPublicacionAdminProps) => {
  const publicada = publicacion.estado === 'publicada';
  const fotos = publicacion.medios.filter((m) => m.tipo === 'imagen').length;
  const videos = publicacion.medios.length - fotos;
  const cuando = fechaHora(publicacion.created_at);

  return (
    <article
      aria-label={`Publicación del ${cuando}`}
      className={`tarjeta-admin flex flex-col gap-4 p-4 sm:flex-row ${enEdicion ? 'ring-2 ring-amber-300' : ''} ${publicada ? '' : 'bg-gray-50/60'}`}
    >
      <Portada publicacion={publicacion} />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500">
          {!publicada && (
            <span className="rounded-full bg-red-50 px-2 py-0.5 font-semibold text-red-700 ring-1 ring-inset ring-red-200">Eliminada</span>
          )}
          {enEdicion && (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
              En edición
            </span>
          )}
          <time dateTime={publicacion.created_at} title={cuando}>
            {cuando}
          </time>
          <span aria-hidden="true">·</span>
          <span>Por {publicacion.autor_nombre}</span>
          {publicacion.editada && publicada && (
            <>
              <span aria-hidden="true">·</span>
              <span>Editada {haceCuantoEnFrase(publicacion.updated_at)}</span>
            </>
          )}
          {!publicada && (
            <>
              <span aria-hidden="true">·</span>
              <span>Eliminada {haceCuantoEnFrase(publicacion.updated_at)}</span>
            </>
          )}
        </div>

        {publicacion.texto ? (
          <p className="mt-1.5 line-clamp-3 whitespace-pre-line break-words text-sm text-gray-700">{publicacion.texto}</p>
        ) : (
          <p className="mt-1.5 text-sm italic text-gray-400">Sin texto: solo fotos o videos</p>
        )}

        <ul aria-label="Métricas" className="mt-3 flex flex-wrap gap-1.5 text-xs">
          <li className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 font-semibold text-rose-700">
            <Heart size={12} className="fill-current" aria-hidden="true" /> {plural(publicacion.corazones, 'corazón', 'corazones')}
          </li>
          <li className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 font-semibold text-sky-700">
            <MessageCircle size={12} aria-hidden="true" /> {plural(publicacion.comentarios, 'comentario', 'comentarios')}
          </li>
          <li
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${
              publicacion.comentarios_ocultos > 0 ? 'bg-amber-50 text-amber-800' : 'bg-gray-100 text-gray-500'
            }`}
          >
            <EyeOff size={12} aria-hidden="true" /> {plural(publicacion.comentarios_ocultos, 'oculto', 'ocultos')}
          </li>
          {publicacion.medios.length > 0 && (
            <li className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 font-medium text-gray-600">
              <Images size={12} aria-hidden="true" />
              {[fotos > 0 ? plural(fotos, 'foto', 'fotos') : null, videos > 0 ? plural(videos, 'video', 'videos') : null]
                .filter(Boolean)
                .join(' · ')}
            </li>
          )}
        </ul>

        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={onModerar} aria-label={`Comentarios de la publicación del ${cuando}`} className={BOTON_ACCION}>
            <MessagesSquare size={14} aria-hidden="true" /> Comentarios
          </button>
          {publicada && (
            <>
              <button
                type="button"
                onClick={onEditar}
                disabled={enEdicion}
                aria-label={`Editar la publicación del ${cuando}`}
                className={BOTON_ACCION}
              >
                <Pencil size={14} aria-hidden="true" /> {enEdicion ? 'Editándola' : 'Editar'}
              </button>
              <button
                type="button"
                onClick={onEliminar}
                aria-label={`Eliminar la publicación del ${cuando}`}
                className={BOTON_ACCION_PELIGRO}
              >
                <Trash2 size={14} aria-hidden="true" /> Eliminar
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
};

export default TarjetaPublicacionAdmin;
