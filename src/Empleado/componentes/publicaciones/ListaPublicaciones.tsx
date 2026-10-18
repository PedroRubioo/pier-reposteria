import type { ReactNode, RefObject } from 'react';
import { Newspaper, RefreshCw, Trash2 } from 'lucide-react';
import Aviso from '../../../components/admin/Aviso';
import EstadoVacio from '../../../components/admin/EstadoVacio';
import Segmentado, { type OpcionSegmentado } from '../../../components/admin/Segmentado';
import type { PublicacionAdmin } from '../../../cliente/feed/tipos';
import type { EstadoPublicacion } from './apiPublicaciones';
import { BOTON_SECUNDARIO } from './estilos';
import TarjetaPublicacionAdmin from './TarjetaPublicacionAdmin';

interface ListaPublicacionesProps {
  estado: EstadoPublicacion;
  onCambiarEstado: (estado: EstadoPublicacion) => void;
  publicaciones: PublicacionAdmin[];
  cargando: boolean;
  error: string | null;
  onReintentar: () => void;
  /** Id de la publicación abierta en el compositor */
  editandoId: number | null;
  onModerar: (publicacion: PublicacionAdmin) => void;
  onEditar: (publicacion: PublicacionAdmin) => void;
  onEliminar: (publicacion: PublicacionAdmin) => void;
  /** Título de la sección: recibe el foco cuando desaparece la tarjeta que lo tenía */
  tituloRef: RefObject<HTMLHeadingElement | null>;
}

const OPCIONES: readonly OpcionSegmentado<EstadoPublicacion>[] = [
  { valor: 'publicada', etiqueta: 'Publicadas' },
  { valor: 'eliminada', etiqueta: 'Eliminadas' },
];

/** Tarjetas con la forma final mientras llega la lista: al llegar nada brinca */
const Esqueleto = () => (
  <div role="status" className="space-y-3">
    <span className="sr-only">Cargando publicaciones…</span>
    {[0, 1, 2].map((i) => (
      <div key={i} className="tarjeta-admin flex flex-col gap-4 p-4 sm:flex-row" aria-hidden="true">
        <div className="aspect-video w-full rounded-lg bg-stone-100 sm:aspect-square sm:w-32" />
        <div className="flex-1 space-y-2.5">
          <div className="h-3.5 w-48 max-w-[80%] rounded bg-stone-100" />
          <div className="h-4 w-full rounded bg-stone-100" />
          <div className="h-4 w-2/3 rounded bg-stone-100" />
          <div className="flex gap-2 pt-1">
            <div className="h-8 w-28 rounded-lg bg-stone-100" />
            <div className="h-8 w-20 rounded-lg bg-stone-100" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

// Lo que ya se publicó (o se eliminó), con sus métricas y acciones. El
// control de arriba cambia entre publicadas y eliminadas.
const ListaPublicaciones = ({
  estado,
  onCambiarEstado,
  publicaciones,
  cargando,
  error,
  onReintentar,
  editandoId,
  onModerar,
  onEditar,
  onEliminar,
  tituloRef,
}: ListaPublicacionesProps) => {
  let contenido: ReactNode;
  if (cargando) {
    contenido = <Esqueleto />;
  } else if (error) {
    contenido = (
      <Aviso
        tono="error"
        titulo="No se pudieron cargar las publicaciones"
        accion={
          <button type="button" onClick={onReintentar} className={BOTON_SECUNDARIO}>
            <RefreshCw size={16} aria-hidden="true" /> Reintentar
          </button>
        }
      >
        {error}
      </Aviso>
    );
  } else if (publicaciones.length === 0) {
    contenido = (
      <div className="tarjeta-admin">
        {estado === 'publicada' ? (
          <EstadoVacio
            icono={Newspaper}
            titulo="Aún no hay publicaciones"
            descripcion="Escribe la primera arriba: aparecerá hasta arriba del inicio de tus clientes."
          />
        ) : (
          <EstadoVacio
            icono={Trash2}
            titulo="No hay publicaciones eliminadas"
            descripcion="Lo que elimines deja de verse en el inicio de los clientes y queda aquí, con sus corazones y comentarios."
          />
        )}
      </div>
    );
  } else {
    contenido = (
      <div className="space-y-3">
        {publicaciones.map((publicacion) => (
          <TarjetaPublicacionAdmin
            key={publicacion.id}
            publicacion={publicacion}
            enEdicion={publicacion.id === editandoId}
            onModerar={() => onModerar(publicacion)}
            onEditar={() => onEditar(publicacion)}
            onEliminar={() => onEliminar(publicacion)}
          />
        ))}
      </div>
    );
  }

  return (
    <section aria-labelledby="titulo-lista-publicaciones" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2
            id="titulo-lista-publicaciones"
            ref={tituloRef}
            tabIndex={-1}
            className="text-[15px] font-semibold text-stone-900 focus:outline-none"
          >
            {estado === 'publicada' ? 'Publicaciones en el inicio' : 'Publicaciones eliminadas'}
          </h2>
          <p className="text-sm text-stone-500">Corazones y comentarios de cada una. Se actualiza sola cada minuto.</p>
        </div>
        <Segmentado opciones={OPCIONES} valor={estado} alCambiar={onCambiarEstado} etiqueta="Qué publicaciones ver" />
      </div>
      {contenido}
    </section>
  );
};

export default ListaPublicaciones;
