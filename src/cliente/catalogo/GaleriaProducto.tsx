import { useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { PanInfo } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { FotoProducto } from '../componentes/FotoProducto';
import { PRESIONABLE } from '../movimiento/clases';
import { CURVA, DURACION } from '../movimiento/tokens';

// Galería del detalle (§4.3): foto grande cuadrada con miniaturas debajo en
// todos los anchos (antes, en teléfono solo había puntos), flechas y
// contador si hay varias. La foto nueva se desliza desde el lado hacia el
// que se avanza (x ±24 + opacidad) y con el dedo se cambia arrastrando más
// de 60 px. Ya no cambia al pasar el cursor por las miniaturas ni se
// bloquea medio segundo entre fotos. Sin fotos, la tarjeta tipográfica.

interface Props {
  /** URLs sin repetir: la principal primero */
  imagenes: readonly string[];
  /** Nombre ya legible */
  nombre: string;
  /** Una sola insignia sobre la foto (Agotado, −N %, Nuevo…) */
  insignia?: ReactNode;
  /** Producto que ya no se vende: la foto en gris */
  apagada?: boolean;
}

const VARIANTES = {
  entra: (direccion: number) => ({ x: direccion * 24, opacity: 0 }),
  centro: { x: 0, opacity: 1 },
  sale: (direccion: number) => ({ x: direccion * -24, opacity: 0 }),
};

const UMBRAL_ARRASTRE = 60;

const FLECHA = `absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-800 shadow-sm ring-1 ring-black/5 hover:bg-white ${PRESIONABLE}`;

export function GaleriaProducto({ imagenes, nombre, insignia, apagada = false }: Props) {
  const [vista, setVista] = useState({ indice: 0, direccion: 1 });
  const total = imagenes.length;
  const indice = Math.min(vista.indice, Math.max(0, total - 1));
  const varias = total > 1;

  const ir = (destino: number, direccion: number) => {
    if (!varias) return;
    const siguiente = (destino + total) % total;
    if (siguiente !== indice) setVista({ indice: siguiente, direccion });
  };

  const alSoltar = (_evento: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -UMBRAL_ARRASTRE) ir(indice + 1, 1);
    else if (info.offset.x > UMBRAL_ARRASTRE) ir(indice - 1, -1);
  };

  const actual = imagenes[indice] ?? null;
  const textoFoto = varias ? `${nombre}, foto ${indice + 1} de ${total}` : nombre;

  return (
    <div className={apagada ? 'grayscale' : undefined}>
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-pier-arena shadow-sm ring-1 ring-black/5">
        <AnimatePresence initial={false} custom={vista.direccion}>
          <motion.div
            key={actual ?? 'sin-foto'}
            custom={vista.direccion}
            variants={VARIANTES}
            initial="entra"
            animate="centro"
            exit="sale"
            transition={{ duration: DURACION.media, ease: CURVA.entrada }}
            drag={varias ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.5}
            dragSnapToOrigin
            onDragEnd={alSoltar}
            className={`absolute inset-0 ${varias ? 'cursor-grab active:cursor-grabbing' : ''}`}
          >
            {/* Sin el arrastre nativo de la imagen (el fantasma del navegador) */}
            <div className="h-full w-full" onDragStart={(e) => e.preventDefault()}>
              <FotoProducto
                url={actual}
                nombre={nombre}
                tamanos="(min-width: 1800px) 800px, (min-width: 1024px) 50vw, 100vw"
                alt={actual ? textoFoto : ''}
                className="h-full w-full"
              />
            </div>
          </motion.div>
        </AnimatePresence>

        {insignia}

        {varias && (
          <>
            <button type="button" onClick={() => ir(indice - 1, -1)} aria-label="Foto anterior" className={`${FLECHA} left-3`}>
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => ir(indice + 1, 1)} aria-label="Foto siguiente" className={`${FLECHA} right-3`}>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
            <p className="absolute bottom-3 right-3 z-10 rounded-md bg-gray-900/75 px-2 py-0.5 text-xs font-semibold tabular-nums text-white">
              <span className="sr-only">Foto </span>
              {indice + 1} / {total}
            </p>
          </>
        )}
      </div>

      {varias && (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]" aria-label="Fotos del producto">
          {imagenes.map((url, i) => (
            <li key={url} className="shrink-0">
              <button
                type="button"
                onClick={() => ir(i, i > indice ? 1 : -1)}
                aria-label={`Ver foto ${i + 1} de ${total}`}
                aria-current={i === indice ? 'true' : undefined}
                className={`block rounded-xl p-0.5 ring-2 ${i === indice ? 'ring-pier-verde' : 'ring-transparent hover:ring-pier-verde/30'} ${PRESIONABLE}`}
              >
                <FotoProducto url={url} nombre={nombre} tamanos="64px" compacta className="h-16 w-16 rounded-[10px]" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
