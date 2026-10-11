import { useState } from 'react';
import { Package } from 'lucide-react';

interface MiniaturaProps {
  url: string | null;
  tamano?: 'sm' | 'md';
}

// Foto pequeña de un producto del catálogo; si no tiene o no carga, un ícono.
export default function Miniatura({ url, tamano = 'md' }: MiniaturaProps) {
  const [fallo, setFallo] = useState(false);
  const medida = tamano === 'sm' ? 'h-9 w-9' : 'h-12 w-12';

  if (!url || fallo) {
    return (
      <span className={`${medida} flex flex-shrink-0 items-center justify-center rounded-lg bg-pier-arena text-pier-verde-oscuro/60`}>
        <Package size={tamano === 'sm' ? 16 : 20} aria-hidden="true" />
      </span>
    );
  }
  return (
    <img
      src={url}
      alt=""
      loading="lazy"
      onError={() => setFallo(true)}
      className={`${medida} flex-shrink-0 rounded-lg bg-pier-arena object-cover`}
    />
  );
}
