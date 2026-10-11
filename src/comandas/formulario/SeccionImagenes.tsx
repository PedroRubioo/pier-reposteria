import { useState } from 'react';
import { AlertCircle, ImageOff, ImagePlus, Loader2, RotateCcw, Trash2 } from 'lucide-react';
import { ACEPTA_IMAGENES } from './imagenes';
import { LIMITES } from './modelo';
import type { ImagenForm } from './modelo';
import type { SubidaPendiente } from './useSubidaImagenes';

interface SeccionImagenesProps {
  imagenes: ImagenForm[];
  pendientes: SubidaPendiente[];
  error?: string;
  onArchivos: (archivos: File[]) => void;
  onQuitar: (indice: number) => void;
  onReintentar: (id: string) => void;
  onDescartar: (id: string) => void;
}

const QUITAR =
  'absolute right-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-lg bg-white/95 text-red-600 shadow ' +
  'transition-colors hover:bg-red-50 presionable';

/** Vista previa local; HEIC no se puede mostrar en casi ningún navegador hasta que se sube */
function VistaLocal({ url, nombre }: { url: string; nombre: string }) {
  const [fallo, setFallo] = useState(false);
  if (fallo) {
    return (
      <span className="flex h-full w-full flex-col items-center justify-center gap-1 bg-gray-100 p-2 text-center text-gray-400">
        <ImageOff size={22} aria-hidden="true" />
        <span className="line-clamp-2 break-all text-[11px]">{nombre}</span>
      </span>
    );
  }
  return <img src={url} alt="" onError={() => setFallo(true)} className="h-full w-full object-cover" />;
}

// Imágenes de referencia: las subidas, las que se están subiendo y el
// recuadro para agregar más (también acepta arrastrar y soltar).
export default function SeccionImagenes({
  imagenes,
  pendientes,
  error,
  onArchivos,
  onQuitar,
  onReintentar,
  onDescartar,
}: SeccionImagenesProps) {
  const [arrastrando, setArrastrando] = useState(false);
  const ocupadas = imagenes.length + pendientes.length;
  const lleno = ocupadas >= LIMITES.imagenes;

  return (
    <div
      onDragOver={(e) => {
        if (lleno) return;
        e.preventDefault();
        setArrastrando(true);
      }}
      onDragLeave={(e) => {
        const destino = e.relatedTarget;
        if (!(destino instanceof Node) || !e.currentTarget.contains(destino)) setArrastrando(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setArrastrando(false);
        if (!lleno) onArchivos(Array.from(e.dataTransfer.files));
      }}
      className={`rounded-2xl transition-colors ${arrastrando ? 'bg-pier-verde/5 ring-2 ring-pier-verde/40' : ''}`}
    >
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {imagenes.map((img, i) => (
          <li key={img.url} className="relative aspect-square overflow-hidden rounded-xl border border-gray-200 bg-pier-arena">
            <a href={img.url} target="_blank" rel="noreferrer" className="block h-full w-full" aria-label={`Ver la imagen ${i + 1} en grande`}>
              <img src={img.url} alt={`Imagen de referencia ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
            </a>
            <button
              id={`quitar-imagen-${i}`}
              type="button"
              onClick={() => onQuitar(i)}
              aria-label={`Quitar la imagen ${i + 1}`}
              title="Quitar"
              className={QUITAR}
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </li>
        ))}

        {pendientes.map((p) => (
          <li key={p.id} className="relative aspect-square overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
            <VistaLocal url={p.vista} nombre={p.nombre} />
            {p.estado === 'error' ? (
              <div className="absolute inset-0 flex flex-col justify-end gap-2 bg-red-950/75 p-2.5 text-white">
                <p className="flex items-start gap-1.5 text-xs font-medium leading-snug">
                  <AlertCircle size={14} className="mt-px flex-shrink-0" aria-hidden="true" />
                  <span className="line-clamp-3">{p.mensaje ?? 'No se pudo subir'}</span>
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onReintentar(p.id)}
                    className="flex items-center justify-center gap-1 rounded-lg bg-white px-2 py-1.5 text-xs font-semibold text-gray-800 presionable"
                  >
                    <RotateCcw size={13} aria-hidden="true" /> Reintentar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDescartar(p.id)}
                    className="flex items-center justify-center gap-1 rounded-lg bg-white/20 px-2 py-1.5 text-xs font-semibold text-white presionable"
                  >
                    <Trash2 size={13} aria-hidden="true" /> Quitar
                  </button>
                </div>
              </div>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/45 text-white">
                <Loader2 size={22} className="animate-spin" aria-hidden="true" />
                <span className="text-xs font-semibold">{p.estado === 'subiendo' ? 'Subiendo…' : 'En espera…'}</span>
              </div>
            )}
          </li>
        ))}

        <li>
          <label
            className={`flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-3 text-center transition-colors focus-within:ring-2 focus-within:ring-pier-verde/40 ${
              lleno
                ? 'cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400'
                : error
                  ? 'cursor-pointer border-red-300 bg-red-50/40 text-red-700 hover:bg-red-50'
                  : 'cursor-pointer border-pier-verde/30 bg-pier-verde/5 text-pier-verde-oscuro hover:bg-pier-verde/10'
            }`}
          >
            <input
              id="campo-imagenes"
              type="file"
              accept={ACEPTA_IMAGENES}
              multiple
              disabled={lleno}
              className="sr-only"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'campo-imagenes-error' : 'campo-imagenes-ayuda'}
              onChange={(e) => {
                const archivos = Array.from(e.target.files ?? []);
                e.target.value = '';
                onArchivos(archivos);
              }}
            />
            <ImagePlus size={26} aria-hidden="true" />
            <span className="text-sm font-semibold">{lleno ? 'Llegaste al máximo' : 'Agregar imágenes'}</span>
            <span className="text-[11px] opacity-80">{ocupadas} de {LIMITES.imagenes}</span>
          </label>
        </li>
      </ul>

      {error ? (
        <p id="campo-imagenes-error" className="mt-3 flex items-start gap-1.5 text-xs font-medium text-red-600">
          <AlertCircle size={14} className="mt-px flex-shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : (
        <p id="campo-imagenes-ayuda" className="mt-3 text-xs text-gray-500">
          JPG, PNG, WEBP, GIF o HEIC de hasta 10 MB cada una. Puedes elegir varias a la vez o arrastrarlas aquí.
        </p>
      )}
    </div>
  );
}
