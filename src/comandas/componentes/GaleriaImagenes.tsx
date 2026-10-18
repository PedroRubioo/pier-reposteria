import { ZoomIn } from 'lucide-react';
import type { ImagenComanda } from '../tipos';
import { miniatura } from './presentacion';

interface GaleriaImagenesProps {
  /** Ya ordenadas */
  imagenes: ImagenComanda[];
  onAbrir: (indice: number) => void;
}

/** Rejilla de imágenes de referencia; cada una abre el visor grande */
const GaleriaImagenes = ({ imagenes, onAbrir }: GaleriaImagenesProps) => (
  <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
    {imagenes.map((imagen, i) => (
      <li key={imagen.id}>
        <button
          type="button"
          onClick={() => onAbrir(i)}
          aria-label={`Ver en grande la imagen ${i + 1} de ${imagenes.length}`}
          className="group relative block aspect-square w-full overflow-hidden rounded-xl bg-stone-100 ring-1 ring-inset ring-stone-200 presionable"
        >
          <img
            src={miniatura(imagen.url, 320)}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <span className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/25 group-hover:opacity-100">
            <ZoomIn size={22} aria-hidden="true" />
          </span>
        </button>
      </li>
    ))}
  </ul>
);

export default GaleriaImagenes;
