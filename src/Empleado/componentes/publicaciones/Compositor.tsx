import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { AlertTriangle, Clapperboard, ImagePlus, Loader2, PencilLine, Send, X } from 'lucide-react';
import AvatarMarca from '../../../cliente/feed/AvatarMarca';
import { ACEPTA_IMAGENES, ACEPTA_VIDEOS, MAX_MEDIOS, MAX_TEXTO, MAX_VIDEOS } from './archivos';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, claseEntrada } from './estilos';
import { fechaHora } from './formato';
import MiniaturaMedio from './MiniaturaMedio';
import type { Compositor as EstadoCompositor } from './useCompositor';

interface CompositorProps {
  compositor: EstadoCompositor;
  guardando: boolean;
  onPublicar: () => void;
  onCancelarEdicion: () => void;
  /** Para llevar el foco al texto al empezar a editar */
  areaTexto: RefObject<HTMLTextAreaElement | null>;
  /** El título recibe el foco al terminar de publicar (el botón queda deshabilitado) */
  tituloRef: RefObject<HTMLHeadingElement | null>;
}

/** A qué control regresar el foco después de mover o quitar un medio */
type Enfoque = { id: number; accion: 'antes' | 'despues' | 'quitar' } | { id: null; accion: 'agregar' };

const ALTURA_MAXIMA_TEXTO = 384;

/** Alto del área de texto según lo escrito (hasta un tope; luego se desplaza) */
const ajustarAltura = (area: HTMLTextAreaElement) => {
  area.style.height = 'auto';
  area.style.height = `${Math.min(area.scrollHeight, ALTURA_MAXIMA_TEXTO)}px`;
};

// Compositor: texto (hasta 3000 caracteres), fotos y videos con su orden y
// el botón de publicar (o de guardar, al editar). Lo que se escribe se ve
// al momento en la vista previa de al lado.
const Compositor = ({ compositor, guardando, onPublicar, onCancelarEdicion, areaTexto, tituloRef }: CompositorProps) => {
  const {
    texto,
    escribir,
    caracteres,
    medios,
    editando,
    rechazos,
    descartarRechazos,
    agregarArchivos,
    quitar,
    mover,
    reintentar,
    videos,
    impedimento,
  } = compositor;
  const idTitulo = useId();
  const idTexto = useId();
  const idContador = useId();
  const idImpedimento = useId();
  const entradaFotos = useRef<HTMLInputElement>(null);
  const entradaVideos = useRef<HTMLInputElement>(null);
  const botonFotos = useRef<HTMLButtonElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const enfoque = useRef<Enfoque | null>(null);

  // El área de texto crece con lo escrito
  useLayoutEffect(() => {
    if (areaTexto.current) ajustarAltura(areaTexto.current);
  }, [texto, areaTexto]);

  // ...y se vuelve a medir si cambia de ancho (ventana, menú lateral que se
  // abre o se cierra): el mismo texto ocupa otro número de renglones
  useEffect(() => {
    const area = areaTexto.current;
    if (!area || typeof ResizeObserver === 'undefined') return;
    let ancho = area.clientWidth;
    const observador = new ResizeObserver(() => {
      // Cambiar el alto también avisa: solo cuenta el ancho
      if (area.clientWidth === ancho) return;
      ancho = area.clientWidth;
      ajustarAltura(area);
    });
    observador.observe(area);
    return () => observador.disconnect();
  }, [areaTexto]);

  // Al mover o quitar un medio, el foco sigue en un control con sentido
  // (React reacomoda los nodos y el navegador puede soltar el foco)
  useEffect(() => {
    const destino = enfoque.current;
    if (!destino) return;
    enfoque.current = null;
    if (destino.id === null) {
      botonFotos.current?.focus();
      return;
    }
    const tarjeta = lista.current?.querySelector<HTMLElement>(`[data-medio="${destino.id}"]`);
    const boton =
      tarjeta?.querySelector<HTMLButtonElement>(`[data-accion="${destino.accion}"]:not(:disabled)`) ??
      tarjeta?.querySelector<HTMLButtonElement>('[data-accion]:not(:disabled)');
    boton?.focus();
  }, [medios]);

  const alMover = (id: number, paso: -1 | 1) => {
    enfoque.current = { id, accion: paso === -1 ? 'antes' : 'despues' };
    mover(id, paso);
  };

  const alQuitar = (id: number) => {
    const i = medios.findIndex((m) => m.id === id);
    const vecino = medios[i + 1] ?? medios[i - 1];
    enfoque.current = vecino ? { id: vecino.id, accion: 'quitar' } : { id: null, accion: 'agregar' };
    quitar(id);
  };

  const alElegir = (entrada: HTMLInputElement) => {
    const archivos = Array.from(entrada.files ?? []);
    // Se limpia para que elegir el mismo archivo otra vez vuelva a avisar
    entrada.value = '';
    if (archivos.length > 0) agregarArchivos(archivos);
  };

  const sinCupo = medios.length >= MAX_MEDIOS;
  const sinCupoVideo = sinCupo || videos >= MAX_VIDEOS;
  const fallidos = medios.filter((m) => m.estado === 'error');
  const excedido = caracteres > MAX_TEXTO;
  const cercaDelLimite = caracteres >= MAX_TEXTO - 300;
  // Con el compositor en blanco basta el botón deshabilitado; ya con algo, se explica qué falta
  const motivo = impedimento && (texto.length > 0 || medios.length > 0 || editando) ? impedimento : null;

  return (
    <section aria-labelledby={idTitulo} className="tarjeta-admin p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {editando ? (
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <PencilLine size={18} aria-hidden="true" />
            </div>
          ) : (
            <AvatarMarca />
          )}
          <div className="min-w-0">
            <h3 id={idTitulo} ref={tituloRef} tabIndex={-1} className="font-bold text-gray-800 focus:outline-none">
              {editando ? 'Editar publicación' : 'Nueva publicación'}
            </h3>
            <p className="text-xs text-gray-500">
              {editando
                ? `Publicada el ${fechaHora(editando.created_at)}. Al guardar, tus clientes verán que fue editada.`
                : 'Sale hasta arriba del inicio de tus clientes, a nombre de Pier Repostería.'}
            </p>
          </div>
        </div>
        {editando && (
          <button type="button" onClick={onCancelarEdicion} disabled={guardando} className={BOTON_SECUNDARIO}>
            <X size={16} aria-hidden="true" /> Cancelar edición
          </button>
        )}
      </div>

      <label htmlFor={idTexto} className="sr-only">
        Texto de la publicación
      </label>
      <textarea
        id={idTexto}
        ref={areaTexto}
        value={texto}
        onChange={(evento) => escribir(evento.target.value)}
        rows={4}
        disabled={guardando}
        aria-describedby={idContador}
        aria-invalid={excedido || undefined}
        placeholder="¿Qué hay de nuevo en Pier? Presume un pastel, cuenta una novedad o avisa de tus horarios…"
        className={`${claseEntrada(excedido)} mt-4 min-h-[7.5rem] resize-none leading-relaxed`}
      />
      <div className="mt-1.5 flex justify-end">
        <span
          id={idContador}
          className={`text-xs tabular-nums ${excedido ? 'font-semibold text-red-600' : cercaDelLimite ? 'text-amber-600' : 'text-gray-400'}`}
        >
          {caracteres.toLocaleString('es-MX')} / {MAX_TEXTO.toLocaleString('es-MX')} caracteres
        </span>
        {/* Solo se anuncia al pasarse, no con cada tecla */}
        {excedido && (
          <span role="status" className="sr-only">
            El texto pasa de {MAX_TEXTO} caracteres
          </span>
        )}
      </div>

      {medios.length > 0 && (
        <ul
          ref={lista}
          aria-label="Fotos y videos, en el orden en que se verán"
          className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 2xl:grid-cols-4"
        >
          {medios.map((medio, i) => (
            <MiniaturaMedio
              key={medio.id}
              medio={medio}
              posicion={i + 1}
              total={medios.length}
              onMover={(paso) => alMover(medio.id, paso)}
              onQuitar={() => alQuitar(medio.id)}
              onReintentar={() => reintentar(medio.id)}
              bloqueado={guardando}
            />
          ))}
        </ul>
      )}

      {fallidos.length > 0 && (
        <ul role="alert" className="mt-3 space-y-1 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
          {fallidos.map((medio) => (
            <li key={medio.id} className="break-words">
              <b>
                {medio.tipo === 'imagen' ? 'Foto' : 'Video'} {medios.indexOf(medio) + 1}
              </b>{' '}
              ({medio.nombre}): {medio.mensaje}
            </li>
          ))}
        </ul>
      )}

      {rechazos.length > 0 && (
        <div role="alert" className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
          <AlertTriangle size={17} className="mt-0.5 flex-shrink-0 text-amber-600" aria-hidden="true" />
          <ul className="min-w-0 flex-1 space-y-1 break-words">
            {rechazos.map((rechazo, i) => (
              <li key={i}>{rechazo}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={descartarRechazos}
            aria-label="Cerrar aviso de archivos"
            className="-my-1.5 -mr-2 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-black/5"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4">
        <button
          ref={botonFotos}
          type="button"
          onClick={() => entradaFotos.current?.click()}
          disabled={guardando || sinCupo}
          className={BOTON_SECUNDARIO}
        >
          <ImagePlus size={17} className="text-pier-verde" aria-hidden="true" /> Fotos
        </button>
        <button
          type="button"
          onClick={() => entradaVideos.current?.click()}
          disabled={guardando || sinCupoVideo}
          className={BOTON_SECUNDARIO}
        >
          <Clapperboard size={17} className="text-pier-dorado-oscuro" aria-hidden="true" /> Video
        </button>
        {/* Ocultos: los abren los botones de arriba (un <label> no se alcanza con el teclado) */}
        <input
          ref={entradaFotos}
          type="file"
          accept={ACEPTA_IMAGENES}
          multiple
          className="hidden"
          onChange={(evento) => alElegir(evento.currentTarget)}
        />
        <input
          ref={entradaVideos}
          type="file"
          accept={ACEPTA_VIDEOS}
          multiple
          className="hidden"
          onChange={(evento) => alElegir(evento.currentTarget)}
        />
        <p className="text-xs text-gray-500">
          {medios.length} de {MAX_MEDIOS} archivos · {videos} de {MAX_VIDEOS} videos
        </p>

        <button
          type="button"
          onClick={onPublicar}
          disabled={guardando || impedimento !== null}
          aria-describedby={motivo ? idImpedimento : undefined}
          className={`${BOTON_PRIMARIO} w-full sm:ml-auto sm:w-auto`}
        >
          {guardando ? <Loader2 size={17} className="animate-spin" aria-hidden="true" /> : <Send size={17} aria-hidden="true" />}
          {guardando ? (editando ? 'Guardando…' : 'Publicando…') : editando ? 'Guardar cambios' : 'Publicar'}
        </button>
      </div>
      {motivo && (
        <p id={idImpedimento} className="mt-2 text-xs text-gray-500 sm:text-right">
          {motivo}
        </p>
      )}
    </section>
  );
};

export default Compositor;
