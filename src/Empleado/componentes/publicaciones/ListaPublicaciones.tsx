import type { ReactNode, RefObject } from 'react';
import { AlertTriangle, Newspaper, RefreshCw, Trash2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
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

const OPCIONES: { clave: EstadoPublicacion; etiqueta: string }[] = [
  { clave: 'publicada', etiqueta: 'Publicadas' },
  { clave: 'eliminada', etiqueta: 'Eliminadas' },
];

/** Tarjetas con la forma final mientras llega la lista: al llegar nada brinca */
const Esqueleto = () => (
  <div role="status" aria-label="Cargando publicaciones" className="space-y-3">
    {[0, 1, 2].map((i) => (
      <div key={i} className="tarjeta-admin flex flex-col gap-4 p-4 sm:flex-row" aria-hidden="true">
        <div className="aspect-video w-full esqueleto sm:aspect-square sm:w-32" />
        <div className="flex-1 space-y-2.5">
          <div className="h-3.5 w-48 max-w-[80%] esqueleto" />
          <div className="h-4 w-full esqueleto" />
          <div className="h-4 w-2/3 esqueleto" />
          <div className="flex gap-1.5 pt-1">
            <div className="h-6 w-24 rounded-full esqueleto" />
            <div className="h-6 w-28 rounded-full esqueleto" />
            <div className="h-6 w-20 rounded-full esqueleto" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

interface EstadoListaProps {
  icono: LucideIcon;
  /** 'error' lo anuncia al lector de pantalla y lo pinta en rojo */
  tono?: 'neutro' | 'error';
  titulo: string;
  texto: string;
  accion?: ReactNode;
}

/** Lista vacía o error de carga, con una salida clara */
const EstadoLista = ({ icono: Icono, tono = 'neutro', titulo, texto, accion }: EstadoListaProps) => (
  <div role={tono === 'error' ? 'alert' : undefined} className="tarjeta-admin px-6 py-12 text-center anim-aparicion">
    <div
      className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${
        tono === 'error' ? 'bg-red-50 text-red-500' : 'bg-gray-100 text-gray-400'
      }`}
    >
      <Icono size={28} aria-hidden="true" />
    </div>
    <h4 className="text-base font-semibold text-gray-700">{titulo}</h4>
    <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">{texto}</p>
    {accion && <div className="mt-5 flex justify-center">{accion}</div>}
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
      <EstadoLista
        icono={AlertTriangle}
        tono="error"
        titulo="No se pudieron cargar las publicaciones"
        texto={error}
        accion={
          <button type="button" onClick={onReintentar} className={BOTON_SECUNDARIO}>
            <RefreshCw size={16} aria-hidden="true" /> Reintentar
          </button>
        }
      />
    );
  } else if (publicaciones.length === 0) {
    contenido =
      estado === 'publicada' ? (
        <EstadoLista
          icono={Newspaper}
          titulo="Aún no hay publicaciones"
          texto="Escribe la primera arriba: aparecerá hasta arriba del inicio de tus clientes."
        />
      ) : (
        <EstadoLista
          icono={Trash2}
          titulo="No hay publicaciones eliminadas"
          texto="Lo que elimines deja de verse en el inicio de los clientes y queda aquí, con sus corazones y comentarios."
        />
      );
  } else {
    contenido = (
      <div className="space-y-3 lista-escalonada">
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
          <h3 id="titulo-lista-publicaciones" ref={tituloRef} tabIndex={-1} className="text-lg font-bold text-gray-800 focus:outline-none">
            {estado === 'publicada' ? 'Publicaciones en el inicio' : 'Publicaciones eliminadas'}
          </h3>
          <p className="text-xs text-gray-500">Corazones y comentarios de cada una. Se actualiza sola cada minuto.</p>
        </div>
        <div
          role="group"
          aria-label="Qué publicaciones ver"
          className="grid w-full grid-cols-2 gap-1 rounded-xl border border-gray-200 bg-white p-1 shadow-sm sm:w-auto"
        >
          {OPCIONES.map(({ clave, etiqueta }) => {
            const activa = clave === estado;
            return (
              <button
                key={clave}
                type="button"
                aria-pressed={activa}
                onClick={() => onCambiarEstado(clave)}
                className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-medium transition-colors presionable ${
                  activa ? 'bg-pier-verde-oscuro text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {etiqueta}
              </button>
            );
          })}
        </div>
      </div>
      {contenido}
    </section>
  );
};

export default ListaPublicaciones;
