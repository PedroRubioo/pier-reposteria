import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Pencil } from 'lucide-react';
import { SECCIONES } from './catalogo';
import type { IdSeccion } from './catalogo';
import { useContenidoSitio } from './ContenidoSitioProvider';
import { MARGEN_ENCABEZADO } from './vistaPrevia';

// Envuelve cada sección pública editable (<div data-seccion="…">).
//
// Fuera de la vista previa es un <div> sin estilos: no cambia nada visible.
// En la vista previa del editor, el MISMO <div> (sin clases ni posición
// extra, para que la página se vea idéntica a la del visitante) muestra al
// pasar el mouse un contorno y un botón flotante "Editar · <sección>" que
// avisa al editor. Contorno y botón se pintan en un portal con position:
// fixed sobre la página: dentro de ella no funcionaría, porque la
// transición de página aplica transform. Si el editor resalta la sección,
// el contorno queda fijo en dorado.

interface PropsSeccionEditable {
  /** Id de la sección en el catálogo (SECCIONES) */
  seccion: IdSeccion;
  children: ReactNode;
  /** Clases del <div> envoltorio, solo si el diseño lo necesita (p. ej. dentro de un grid) */
  className?: string;
}

interface Rectangulo {
  top: number;
  left: number;
  width: number;
  height: number;
}

// Por debajo del encabezado público (z 60) y por encima del pie (z 56)
const CAPA_MARCO = 58;
// Tiempo para pasar del contorno al botón sin que el botón desaparezca
const ESPERA_SALIDA_MS = 160;

const mismoRectangulo = (a: Rectangulo | null, b: DOMRect) =>
  a !== null && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height;

/** Posición en pantalla del envoltorio mientras está activo (scroll, resize, cambios de alto) */
function useRectangulo(ref: RefObject<HTMLDivElement | null>, activo: boolean): Rectangulo | null {
  const [rectangulo, setRectangulo] = useState<Rectangulo | null>(null);

  useLayoutEffect(() => {
    const elemento = ref.current;
    if (!activo || !elemento) return;
    let cuadro = 0;
    const medir = () => {
      cuadro = 0;
      const r = elemento.getBoundingClientRect();
      setRectangulo((previo) =>
        mismoRectangulo(previo, r) ? previo : { top: r.top, left: r.left, width: r.width, height: r.height },
      );
    };
    const programar = () => {
      if (!cuadro) cuadro = requestAnimationFrame(medir);
    };
    medir();
    window.addEventListener('scroll', programar, { passive: true });
    window.addEventListener('resize', programar);
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(programar);
    observador?.observe(elemento);
    return () => {
      cancelAnimationFrame(cuadro);
      window.removeEventListener('scroll', programar);
      window.removeEventListener('resize', programar);
      observador?.disconnect();
      setRectangulo(null);
    };
  }, [ref, activo]);

  return rectangulo;
}

function SeccionEnVistaPrevia({ seccion, children, className }: PropsSeccionEditable) {
  const { resaltada, editarSeccion } = useContenidoSitio();
  const ref = useRef<HTMLDivElement>(null);
  const salida = useRef<number | undefined>(undefined);
  const [encima, setEncima] = useState(false);
  const esResaltada = resaltada === seccion;
  const rectangulo = useRectangulo(ref, encima || esResaltada);

  const entrar = useCallback(() => {
    window.clearTimeout(salida.current);
    setEncima(true);
  }, []);

  const salir = useCallback(() => {
    window.clearTimeout(salida.current);
    salida.current = window.setTimeout(() => setEncima(false), ESPERA_SALIDA_MS);
  }, []);

  useEffect(() => () => window.clearTimeout(salida.current), []);

  const etiqueta = SECCIONES[seccion].etiqueta;
  let marco: ReactNode = null;
  if (rectangulo && rectangulo.width > 0 && rectangulo.height > 0) {
    const anchoVisible = document.documentElement.clientWidth;
    // El botón va arriba a la derecha de la parte VISIBLE de la sección (las
    // secciones de 3–5 pantallas de alto lo mantienen a la vista)
    const arriba = Math.max(
      rectangulo.top,
      Math.min(Math.max(rectangulo.top, MARGEN_ENCABEZADO) + 12, rectangulo.top + rectangulo.height - 52),
    );
    const derecha = Math.max(0, anchoVisible - (rectangulo.left + rectangulo.width)) + 12;
    marco = createPortal(
      <div className="pointer-events-none fixed inset-0" style={{ zIndex: CAPA_MARCO }}>
        <div
          className={`absolute rounded-xl border-2 ${
            esResaltada ? 'border-pier-dorado bg-pier-dorado/5' : 'border-dashed border-pier-verde'
          }`}
          style={{ top: rectangulo.top, left: rectangulo.left, width: rectangulo.width, height: rectangulo.height }}
        />
        {(encima || esResaltada) && (
          <button
            type="button"
            onClick={() => editarSeccion(seccion)}
            onMouseEnter={entrar}
            onMouseLeave={salir}
            className="pointer-events-auto absolute inline-flex max-w-[calc(100vw-24px)] items-center gap-1.5 rounded-full bg-pier-verde-oscuro px-4 py-2 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-pier-verde focus:outline-none focus-visible:ring-2 focus-visible:ring-pier-dorado"
            style={{ top: arriba, right: derecha }}
          >
            <Pencil size={14} aria-hidden="true" className="shrink-0" />
            <span className="truncate">Editar · {etiqueta}</span>
          </button>
        )}
      </div>,
      document.body,
    );
  }

  return (
    <>
      <div ref={ref} data-seccion={seccion} className={className} onMouseEnter={entrar} onMouseLeave={salir}>
        {children}
      </div>
      {marco}
    </>
  );
}

const SeccionEditable = ({ seccion, children, className }: PropsSeccionEditable) => {
  const { vistaPrevia } = useContenidoSitio();
  if (!vistaPrevia) {
    return (
      <div data-seccion={seccion} className={className}>
        {children}
      </div>
    );
  }
  return (
    <SeccionEnVistaPrevia seccion={seccion} className={className}>
      {children}
    </SeccionEnVistaPrevia>
  );
};

export default SeccionEditable;
