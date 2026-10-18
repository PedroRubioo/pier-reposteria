import { useId } from 'react';
import { Newspaper } from 'lucide-react';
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
      <div className="mb-3">
        <h2 id={idTitulo} className="text-[15px] font-semibold text-stone-900">
          Vista previa
        </h2>
        <p className="text-sm text-stone-500">Así la verán tus clientes en su inicio.</p>
      </div>
      {/* El marco lleva el fondo del inicio del cliente (pier-*): es la vista
          del cliente, no del panel */}
      <div className="rounded-xl border border-stone-200 bg-pier-arena p-3 sm:p-4">
        <div className="mx-auto w-full max-w-[34rem]">
          {vacia ? (
            <div className="rounded-xl border border-dashed border-stone-300 bg-white/70 px-6 py-12 text-center">
              <Newspaper size={24} className="mx-auto text-stone-400" aria-hidden="true" />
              <p className="mt-2 text-sm text-stone-500">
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
