import { useId } from 'react';
import { Eye, Newspaper } from 'lucide-react';
import TarjetaPublicacion from '../../../cliente/feed/TarjetaPublicacion';
import type { MedioPublicacion, PublicacionAdmin, PublicacionFeed } from '../../../cliente/feed/tipos';
import type { MedioCompositor } from './useCompositor';

interface VistaPreviaProps {
  /** Texto ya recortado; null si no hay */
  texto: string | null;
  medios: MedioCompositor[];
  /** La publicación que se edita (su fecha y sus métricas), o null si es nueva */
  editando: PublicacionAdmin | null;
}

/**
 * Id del medio dentro de la tarjeta. Una foto pasa de su vista local
 * (blob:) a la de Cloudinary al terminar de subir: con otro id la tarjeta
 * vuelve a montar esa foto y no se queda con el error de una vista local
 * que el navegador no supo mostrar (una HEIC en Chrome).
 */
const idEnTarjeta = (medio: MedioCompositor): number => (medio.vista.startsWith('blob:') ? medio.id : -medio.id);

// La publicación tal como la verá el cliente en su inicio: es la misma
// tarjeta del feed (src/cliente/feed), en modo de solo lectura y sobre el
// fondo arena del inicio. Las fotos y videos se ven desde que se eligen,
// mientras suben; los que fallaron no se publican y no salen.
const VistaPrevia = ({ texto, medios, editando }: VistaPreviaProps) => {
  const idTitulo = useId();
  const enTarjeta: MedioPublicacion[] = medios
    .filter((m) => m.estado !== 'error')
    .map((m) => ({
      id: idEnTarjeta(m),
      tipo: m.tipo,
      url: m.vista,
      poster_url: m.poster,
      ancho: m.medio?.ancho ?? null,
      alto: m.medio?.alto ?? null,
      duracion: m.medio?.duracion ?? null,
    }));

  const publicacion: PublicacionFeed = {
    id: editando?.id ?? 0,
    texto,
    // Una nueva sale "hace un momento": se toma la hora de cada pintado
    created_at: editando?.created_at ?? new Date().toISOString(),
    // Al guardar una edición, el cliente la verá marcada como editada
    editada: editando !== null,
    autor: { nombre: 'Pier Repostería' },
    medios: enTarjeta,
    corazones: editando?.corazones ?? 0,
    me_encanta: false,
    total_comentarios: editando?.comentarios ?? 0,
    comentarios_recientes: [],
  };
  const vacia = !texto && enTarjeta.length === 0;

  return (
    <section aria-labelledby={idTitulo} className="min-w-0">
      <div className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <h3 id={idTitulo} className="flex items-center gap-1.5 font-bold text-gray-800">
          <Eye size={17} className="text-pier-verde" aria-hidden="true" /> Vista previa
        </h3>
        <p className="text-xs text-gray-500">Así la verán tus clientes en su inicio</p>
      </div>
      <div className="rounded-2xl bg-pier-arena p-3 ring-1 ring-black/5 sm:p-4">
        <div className="mx-auto w-full max-w-[34rem]">
          {vacia ? (
            <div className="rounded-2xl border-2 border-dashed border-pier-arena-oscuro bg-white/70 px-6 py-12 text-center">
              <Newspaper size={32} className="mx-auto text-pier-verde/40" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-gray-500">
                Aquí aparece la publicación en cuanto escribas algo o agregues fotos.
              </p>
            </div>
          ) : (
            // Con un solo medio no hay carrusel que conserve su lugar: la
            // tarjeta se vuelve a montar cuando ese medio cambia de vista
            <TarjetaPublicacion key={enTarjeta.length === 1 ? enTarjeta[0].id : 0} publicacion={publicacion} />
          )}
        </div>
      </div>
    </section>
  );
};

export default VistaPrevia;
