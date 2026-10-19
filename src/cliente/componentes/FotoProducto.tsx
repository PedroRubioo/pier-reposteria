import { useState } from 'react';
import { srcDe, srcsetDe } from '../feed/imagenes';
import { FOTO_ZOOM } from '../movimiento/clases';

// Foto de producto del cliente. Reemplaza la foto de stock de Unsplash
// (70 de 91 productos no tienen foto): sin foto, o si no carga, una tarjeta
// tipográfica con el nombre del producto sobre el fondo arena. La foto entra
// con opacidad al cargar, sin salto (el fondo arena ocupa su lugar).
//
// El contenedor toma su tamaño de className (p. ej. "aspect-square w-full"
// o "h-14 w-14 rounded-xl"); la imagen lo llena con object-cover.

interface Props {
  url: string | null;
  /** El nombre ya legible (la tarjeta sin foto lo muestra) */
  nombre: string;
  /** Atributo sizes: qué tan ancha se ve la foto («(min-width: 1024px) 25vw, 50vw») */
  tamanos: string;
  /** Por defecto '': el nombre ya está escrito junto a la foto */
  alt?: string;
  className?: string;
  /** Acercamiento suave con el cursor (el padre lleva `group`) */
  zoom?: boolean;
  /** Cajas de menos de 96 px: sin foto muestra solo la inicial */
  compacta?: boolean;
}

export function FotoProducto({ url, nombre, tamanos, alt = '', className = '', zoom = false, compacta = false }: Props) {
  const [fallo, setFallo] = useState<string | null>(null);
  const conFoto = Boolean(url) && fallo !== url;

  return (
    <div className={`relative overflow-hidden bg-pier-arena ${className}`}>
      {conFoto && url ? (
        <Imagen key={url} url={url} tamanos={tamanos} alt={alt} zoom={zoom} onFallo={() => setFallo(url)} />
      ) : (
        <SinFoto nombre={nombre} compacta={compacta} />
      )}
    </div>
  );
}

function Imagen({ url, tamanos, alt, zoom, onFallo }: { url: string; tamanos: string; alt: string; zoom: boolean; onFallo: () => void }) {
  const [cargada, setCargada] = useState(false);
  const srcSet = srcsetDe(url);

  return (
    <span className={`block h-full w-full transition-opacity duration-300 ease-out ${cargada ? 'opacity-100' : 'opacity-0'}`}>
      <img
        ref={(imagen) => {
          // Desde la caché puede llegar completa antes de escuchar onLoad
          if (!cargada && imagen?.complete && imagen.naturalWidth > 0) setCargada(true);
        }}
        src={srcDe(url)}
        srcSet={srcSet}
        sizes={srcSet ? tamanos : undefined}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setCargada(true)}
        onError={onFallo}
        className={`h-full w-full object-cover ${zoom ? FOTO_ZOOM : ''}`}
      />
    </span>
  );
}

function SinFoto({ nombre, compacta }: { nombre: string; compacta: boolean }) {
  if (compacta) {
    return (
      <div aria-hidden="true" className="flex h-full w-full items-center justify-center">
        <span className="font-heading text-xl font-medium text-pier-verde-oscuro/80">{Array.from(nombre.trim())[0] ?? ''}</span>
      </div>
    );
  }
  return (
    <div aria-hidden="true" className="flex h-full w-full flex-col items-center justify-center gap-2.5 p-4 text-center">
      <span className="h-px w-6 bg-pier-dorado" />
      <span className="line-clamp-3 font-heading text-[15px] font-medium leading-snug text-pier-verde-oscuro/80 sm:text-lg">
        {nombre}
      </span>
    </div>
  );
}
