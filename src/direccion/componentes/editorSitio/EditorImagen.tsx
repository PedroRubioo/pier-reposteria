import { useEffect, useId, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { ImageOff, Loader2, Trash2, TriangleAlert, Upload, X } from 'lucide-react';
import type { CampoImagen } from '../../../sitio/tipos';
import { ACEPTAR_IMAGENES, esCancelacion, mensajeErrorContenido, subirImagenSitio } from '../../../sitio/api';
import { urlImagen } from '../../../sitio/imagenesLocales';
import { rutaATexto } from './borrador';
import type { Segmento } from './borrador';
import { aTexto } from './formulario';
import type { EdicionBloque } from './formulario';
import { MensajeError } from './EnvolturaCampo';

// Campo de foto: miniatura de la foto actual, "Subir foto" con el avance
// REAL de la subida (se puede cancelar), "Quitar" en las fotos opcionales y
// el tamaño recomendado. La foto subida queda en Cloudinary y el campo
// guarda su URL; se publica junto con lo demás.

interface PropsEditorImagen {
  campo: CampoImagen;
  valor: unknown;
  ruta: readonly Segmento[];
  edicion: EdicionBloque;
}

interface Medidas {
  ancho: number;
  alto: number;
}

/** Aviso si la foto subida es mucho más chica que la recomendada o de otra orientación */
function avisoMedidas(medidas: Medidas, campo: CampoImagen): string | null {
  const { recomendado } = campo;
  const horizontal = recomendado.ancho > recomendado.alto * 1.1;
  if (horizontal && medidas.alto > medidas.ancho) {
    return `La foto es vertical (${medidas.ancho} × ${medidas.alto} px) y este espacio es horizontal: puede recortarse.`;
  }
  if (medidas.ancho < recomendado.ancho * 0.5) {
    return `La foto mide ${medidas.ancho} × ${medidas.alto} px: puede verse borrosa. Lo ideal es ${recomendado.descripcion.toLowerCase()}.`;
  }
  return null;
}

export default function EditorImagen({ campo, valor, ruta, edicion }: PropsEditorImagen) {
  const id = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const control = useRef<AbortController | null>(null);
  const [progreso, setProgreso] = useState<number | null>(null);
  const [errorSubida, setErrorSubida] = useState<string | null>(null);
  const [medidas, setMedidas] = useState<Medidas | null>(null);

  // Cerrar la sección o el panel cancela una subida a medias
  useEffect(() => () => control.current?.abort(), []);

  const actual = aTexto(valor).trim();
  const vista = urlImagen(actual, 480);
  const subiendo = progreso !== null;
  let error: string | null = edicion.errores[rutaATexto(ruta)] ?? errorSubida;
  if (!error && actual && !vista) error = 'Esta foto no se puede mostrar. Sube otra.';
  if (!error && !actual && !campo.opcional) error = 'Falta la foto: súbela para poder publicar.';
  const aviso = medidas ? avisoMedidas(medidas, campo) : null;
  const { ancho, alto, descripcion } = campo.recomendado;

  const subir = async (archivo: File) => {
    control.current?.abort();
    const actualControl = new AbortController();
    control.current = actualControl;
    setErrorSubida(null);
    setMedidas(null);
    setProgreso(0);
    try {
      const imagen = await subirImagenSitio(archivo, { alProgreso: setProgreso, signal: actualControl.signal });
      edicion.actualizar(ruta, () => imagen.url);
      setMedidas({ ancho: imagen.ancho, alto: imagen.alto });
    } catch (causa) {
      if (!esCancelacion(causa)) setErrorSubida(mensajeErrorContenido(causa));
    } finally {
      if (control.current === actualControl) {
        control.current = null;
        setProgreso(null);
      }
    }
  };

  const alElegir = (evento: ChangeEvent<HTMLInputElement>) => {
    const archivo = evento.target.files?.[0];
    // Limpiar el input permite volver a elegir el mismo archivo
    evento.target.value = '';
    if (archivo) void subir(archivo);
  };

  const quitar = () => {
    setMedidas(null);
    setErrorSubida(null);
    edicion.actualizar(ruta, () => '');
  };

  return (
    <div role="group" aria-labelledby={`${id}-etiqueta`}>
      <p id={`${id}-etiqueta`} className="mb-1 text-sm font-medium text-stone-700">
        {campo.etiqueta}
        {campo.opcional && <span className="ml-1 text-xs font-normal text-stone-400">(opcional)</span>}
      </p>
      <div className="flex items-start gap-3">
        <div
          className="relative w-28 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-50"
          style={{ aspectRatio: `${ancho} / ${alto}` }}
        >
          {vista ? (
            <img src={vista} alt={`Foto actual: ${campo.etiqueta}`} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 text-stone-400">
              <ImageOff size={18} aria-hidden="true" />
              <span className="text-xs">Sin foto</span>
            </div>
          )}
          {progreso !== null && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/45 text-xs font-semibold text-white">
              {progreso < 100 ? `${progreso}%` : <Loader2 size={18} className="motion-safe:animate-spin" aria-hidden="true" />}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => entrada.current?.click()}
              disabled={subiendo}
              aria-describedby={`${id}-recomendado`}
              className="presionable inline-flex items-center gap-1.5 rounded-lg border border-acento/30 bg-acento/10 px-2.5 py-1.5 text-xs font-semibold text-acento hover:bg-acento/15 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload size={14} aria-hidden="true" /> Subir foto
            </button>
            {subiendo ? (
              <button
                type="button"
                onClick={() => control.current?.abort()}
                className="presionable inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-50"
              >
                <X size={14} aria-hidden="true" /> Cancelar
              </button>
            ) : (
              campo.opcional &&
              actual && (
                <button
                  type="button"
                  onClick={quitar}
                  className="presionable inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 size={14} aria-hidden="true" /> Quitar
                </button>
              )
            )}
          </div>
          <p id={`${id}-recomendado`} className="text-xs text-stone-500">
            Recomendado: {descripcion}
          </p>
          {progreso !== null && (
            <div>
              <div
                role="progressbar"
                aria-label={`Subiendo ${campo.etiqueta.toLowerCase()}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progreso}
                className="h-1.5 overflow-hidden rounded-full bg-stone-100"
              >
                <div className="h-full rounded-full bg-acento transition-[width]" style={{ width: `${progreso}%` }} />
              </div>
              <p className="mt-1 text-xs text-stone-500" aria-live="polite">
                {progreso < 100 ? 'Subiendo la foto…' : 'Preparando la foto…'}
              </p>
            </div>
          )}
        </div>
      </div>
      {campo.ayuda && <p className="mt-1.5 text-xs text-stone-500">{campo.ayuda}</p>}
      {aviso && !error && (
        <p className="mt-1.5 flex items-start gap-1 text-xs font-medium text-amber-700">
          <TriangleAlert size={14} aria-hidden="true" className="mt-px shrink-0" />
          <span>{aviso}</span>
        </p>
      )}
      {error && <MensajeError texto={error} />}
      <input ref={entrada} type="file" accept={ACEPTAR_IMAGENES} onChange={alElegir} className="hidden" tabIndex={-1} aria-hidden="true" />
    </div>
  );
}
