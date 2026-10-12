import { useState } from 'react';
import { CakeSlice } from 'lucide-react';
import { srcDe, srcsetDe } from './imagenes';

interface Props {
  url: string | null;
  /** Atributo sizes: qué tan ancha se ve la imagen en pantalla */
  tamanos: string;
  alt?: string;
  /** Clases extra del <img> (p. ej. el acercamiento al pasar el cursor) */
  className?: string;
}

// Foto de producto de las promociones y las sugerencias. Sin foto, o si no
// carga, queda un fondo arena con un pastelito en vez de un hueco.
export default function ImagenProducto({ url, tamanos, alt = '', className = '' }: Props) {
  const [fallo, setFallo] = useState(false);

  if (!url || fallo) {
    return (
      <div className="flex h-full w-full items-center justify-center text-pier-verde/40">
        <CakeSlice size={36} aria-hidden="true" />
      </div>
    );
  }

  const srcSet = srcsetDe(url);
  return (
    <img
      src={srcDe(url)}
      srcSet={srcSet}
      sizes={srcSet ? tamanos : undefined}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFallo(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}
