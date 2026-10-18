import type { Ref } from 'react';
import { Loader2 } from 'lucide-react';
import { rutaVistaPrevia } from '../../../sitio/vistaPrevia';

// Vista previa del editor: la página pública REAL en un iframe con
// ?editor=1 (src/sitio/vistaPrevia.ts). En Computadora ocupa todo el ancho
// disponible; en Teléfono, 390 px dentro de un marco de celular. Cambiar de
// vista NO recarga la página (el iframe es el mismo); cambiar de página sí
// (`version` nueva = iframe nuevo).

export type Dispositivo = 'computadora' | 'telefono';

interface PropsVistaPrevia {
  ref: Ref<HTMLIFrameElement>;
  /** Ruta pública, p. ej. /nosotros */
  ruta: string;
  /** Cambia en cada elección de página: vuelve a cargar el iframe */
  version: number;
  dispositivo: Dispositivo;
  /** La página avisó que está lista (o terminó de cargar) */
  lista: boolean;
  titulo: string;
  alCargar: () => void;
}

export default function VistaPrevia({ ref, ruta, version, dispositivo, lista, titulo, alCargar }: PropsVistaPrevia) {
  const telefono = dispositivo === 'telefono';

  return (
    <div
      className={`relative h-full overflow-hidden rounded-2xl border border-gray-200 ${
        telefono ? 'bg-gradient-to-b from-gray-100 to-gray-200/80' : 'bg-white shadow-sm'
      }`}
    >
      {/* Teléfono: 390 px de pantalla + 6 px de marco por lado. La misma
          estructura en ambas vistas para que el iframe no se vuelva a montar.
          El iframe se recorta a la esquina interior con clip-path: con solo
          border-radius en el marco, Chrome deja asomar sus esquinas cuadradas */}
      <div className={telefono ? 'mx-auto h-full w-[402px] max-w-full py-4 drop-shadow-xl' : 'h-full w-full'}>
        <div
          className={
            telefono ? 'h-full w-full overflow-hidden rounded-[2rem] border-[6px] border-gray-800 bg-white' : 'h-full w-full'
          }
        >
          <iframe
            key={version}
            ref={ref}
            src={rutaVistaPrevia(ruta)}
            title={titulo}
            onLoad={alCargar}
            className={`block h-full w-full bg-white ${telefono ? '[clip-path:inset(0_round_1.625rem)]' : ''}`}
          />
        </div>
      </div>
      {!lista && (
        <div
          role="status"
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/80 text-sm text-gray-500"
        >
          <Loader2 size={28} aria-hidden="true" className="text-[#2d1b4e] motion-safe:animate-spin" />
          Cargando la página…
        </div>
      )}
    </div>
  );
}
