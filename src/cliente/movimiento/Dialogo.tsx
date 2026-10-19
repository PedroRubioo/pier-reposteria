import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useDragControls, useIsPresent } from 'motion/react';
import type { PanInfo } from 'motion/react';
import { X } from 'lucide-react';
import { Desplegable } from './Desplegable';
import { useAnchoMinimo } from './useAnchoMinimo';
import { useMovimientoReducido } from './useMovimientoReducido';
import { PRESIONABLE } from './clases';
import { CURVA, DURACION, RESORTE } from './tokens';

// Diálogo del cliente (Diseno_Panel_Cliente.md §2.3, punto 8): centrado, u
// hoja que sube desde abajo en teléfono (< 640 px) y se centra en
// escritorio. Va en portal a <body> (la transición de página aplica
// transform y atraparía un fixed) en la capa z-[60].
//
// Accesible como el de feed/DialogoConfirmacion: role="dialog" con
// aria-modal, foco al primer control, Tab atrapado, Escape, clic fuera,
// scroll del body bloqueado y el foco de regreso a donde estaba (al empezar
// la salida, no al terminarla).
//
// El arrastre de la hoja SOLO empieza en la agarradera: con drag y
// dragListener activos, motion pone touch-action: pan-x y user-select: none
// a todo el panel (render/html/use-props.mjs:36-48) y en teléfono no se
// podría desplazar el cuerpo ni seleccionar el texto de los campos.

export interface PropsDialogo {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  descripcion?: string;
  /** 'hoja': desde abajo en teléfono (< 640 px) y centrado en escritorio */
  variante?: 'centrado' | 'hoja';
  /** max-w-sm · max-w-lg · max-w-2xl (por defecto 'md') */
  tamano?: 'sm' | 'md' | 'lg';
  /** Mientras procesa: ni Escape, ni clic fuera, ni arrastre, ni «Cerrar» cierran */
  bloqueado?: boolean;
  /** Solo 'hoja' en teléfono: cerrar arrastrando la agarradera (por defecto true) */
  arrastrable?: boolean;
  /** true: cerrar pide confirmar antes de descartar */
  cambiosSinGuardar?: boolean;
  /** Botones. En teléfono se apilan (el último queda arriba); desde 640 px, en fila a la derecha */
  pie?: ReactNode;
  children?: ReactNode;
}

const ANCHOS = { sm: 'sm:max-w-sm', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' } as const;

const ENFOCABLES =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Diálogos abiertos, el último arriba: solo ese atiende teclado y clic fuera.
// El scroll del body se bloquea con el primero y se libera con el último.
const pila: symbol[] = [];
let overflowOriginal = '';

const BOTON_CHICO = 'inline-flex h-9 items-center justify-center rounded-xl px-4 text-sm font-semibold';

export function Dialogo(props: PropsDialogo) {
  return createPortal(
    <AnimatePresence>{props.abierto && <PanelDialogo key="dialogo" {...props} />}</AnimatePresence>,
    document.body,
  );
}

function PanelDialogo({
  onCerrar,
  titulo,
  descripcion,
  variante = 'centrado',
  tamano = 'md',
  bloqueado = false,
  arrastrable = true,
  cambiosSinGuardar = false,
  pie,
  children,
}: PropsDialogo) {
  const presente = useIsPresent();
  const reducido = useMovimientoReducido();
  const escritorio = useAnchoMinimo(640);
  const comoHoja = variante === 'hoja' && !escritorio;
  const conAgarradera = comoHoja && arrastrable;

  const idTitulo = useId();
  const idDescripcion = useId();
  const idAviso = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const seguirRef = useRef<HTMLButtonElement>(null);
  const pulsoEnVelo = useRef(false);
  const miId = useRef<symbol | null>(null);
  const controlesArrastre = useDragControls();
  const [confirmando, setConfirmando] = useState(false);
  const mostrarConfirmacion = confirmando && cambiosSinGuardar;

  const intentarCerrar = () => {
    if (bloqueado) return;
    if (cambiosSinGuardar) {
      setConfirmando(true);
      return;
    }
    onCerrar();
  };
  // Los escuchas del documento siempre llaman a la versión más reciente
  const actual = useRef(intentarCerrar);
  useEffect(() => {
    actual.current = intentarCerrar;
  });

  // Al aparecer «Tienes cambios sin guardar», el foco va a «Seguir editando»
  useEffect(() => {
    if (mostrarConfirmacion) seguirRef.current?.focus({ preventScroll: true });
  }, [mostrarConfirmacion]);

  useEffect(() => {
    if (!presente) return;
    const id = Symbol('dialogo');
    miId.current = id;
    if (pila.length === 0) {
      overflowOriginal = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    pila.push(id);

    const panel = panelRef.current;
    const previo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const primero = panel?.querySelector<HTMLElement>(ENFOCABLES);
    (primero ?? panel)?.focus({ preventScroll: true });

    const alTeclear = (e: KeyboardEvent) => {
      if (pila[pila.length - 1] !== id || !panel) return;
      if (e.key === 'Escape') {
        if (e.defaultPrevented) return;
        e.preventDefault();
        actual.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const activo = document.activeElement;
      const dentro = activo instanceof Node && panel.contains(activo);
      // El foco está en otra capa encima (p. ej. el mapa del checkout): no se toca
      if (!dentro && activo !== null && activo !== document.body) return;
      const enfocables = Array.from(panel.querySelectorAll<HTMLElement>(ENFOCABLES)).filter(
        (elemento) => elemento.getClientRects().length > 0,
      );
      if (enfocables.length === 0) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const inicio = enfocables[0];
      const fin = enfocables[enfocables.length - 1];
      if (e.shiftKey && (activo === inicio || activo === panel || !dentro)) {
        e.preventDefault();
        fin.focus();
      } else if (!e.shiftKey && (activo === fin || !dentro)) {
        e.preventDefault();
        inicio.focus();
      }
    };

    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('keydown', alTeclear);
      const indice = pila.indexOf(id);
      if (indice >= 0) pila.splice(indice, 1);
      if (pila.length === 0) document.body.style.overflow = overflowOriginal;
      if (previo?.isConnected) previo.focus({ preventScroll: true });
    };
  }, [presente]);

  const alSoltar = (_evento: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 500) actual.current();
  };

  const animacionPanel = comoHoja
    ? reducido
      ? {
          initial: { opacity: 0 },
          animate: { opacity: 1, transition: { duration: DURACION.corta } },
          exit: { opacity: 0, transition: { duration: DURACION.corta } },
        }
      : {
          initial: { y: '100%' },
          animate: { y: 0, transition: RESORTE.hoja },
          exit: { y: '100%', transition: { duration: DURACION.media, ease: CURVA.salida } },
        }
    : {
        initial: { opacity: 0, scale: 0.96 },
        animate: { opacity: 1, scale: 1, transition: RESORTE.ui },
        exit: { opacity: 0, scale: 0.96, transition: { duration: DURACION.corta, ease: CURVA.salida } },
      };

  return (
    <div className={`fixed inset-0 z-[60] ${presente ? '' : 'pointer-events-none'}`}>
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-black/50"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: DURACION.corta }}
        onMouseDown={(e) => {
          pulsoEnVelo.current = e.target === e.currentTarget;
        }}
        onClick={(e) => {
          const arriba = pila[pila.length - 1] === miId.current;
          if (pulsoEnVelo.current && e.target === e.currentTarget && arriba) actual.current();
          pulsoEnVelo.current = false;
        }}
      />
      <div
        className={`pointer-events-none absolute inset-0 flex justify-center ${comoHoja ? 'items-end' : 'items-center p-4'}`}
      >
        <motion.div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={idTitulo}
          aria-describedby={descripcion ? idDescripcion : undefined}
          tabIndex={-1}
          className={`pointer-events-auto relative flex w-full flex-col bg-white shadow-xl outline-none ${
            comoHoja
              ? 'max-h-[calc(100dvh-2.5rem)] rounded-t-2xl pb-[env(safe-area-inset-bottom)]'
              : `max-h-[calc(100dvh-2rem)] rounded-2xl ${ANCHOS[tamano]}`
          }`}
          {...animacionPanel}
          drag={conAgarradera ? 'y' : false}
          dragListener={false}
          dragControls={controlesArrastre}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.6 }}
          onDragEnd={alSoltar}
        >
          {conAgarradera && (
            <div
              aria-hidden="true"
              className={`flex h-11 shrink-0 touch-none items-center justify-center ${bloqueado ? '' : 'cursor-grab active:cursor-grabbing'}`}
              onPointerDown={(e) => {
                if (!bloqueado) controlesArrastre.start(e);
              }}
            >
              <span className="h-1 w-10 rounded-full bg-gray-300" />
            </div>
          )}

          <div className={`flex shrink-0 items-start gap-3 px-5 pb-3 ${conAgarradera ? '' : 'pt-4'}`}>
            <div className="min-w-0 flex-1 pt-2">
              <h2 id={idTitulo} className="font-heading text-xl font-semibold leading-snug text-gray-900">
                {titulo}
              </h2>
              {descripcion && (
                <p id={idDescripcion} className="mt-1 text-[14px] text-gray-600">
                  {descripcion}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={intentarCerrar}
              disabled={bloqueado}
              aria-label="Cerrar"
              className={`-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-gray-500 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-40 ${PRESIONABLE}`}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <Desplegable abierto={mostrarConfirmacion} id={idAviso} className="mx-5 mb-3 shrink-0">
            <div role="alert" className="rounded-xl bg-amber-50 p-3 ring-1 ring-amber-200">
              <p className="text-[14px] font-semibold text-gray-900">Tienes cambios sin guardar</p>
              <p className="mt-0.5 text-[13px] text-gray-700">Si cierras ahora, se pierde lo que escribiste.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  ref={seguirRef}
                  type="button"
                  onClick={() => setConfirmando(false)}
                  className={`${BOTON_CHICO} bg-white text-pier-verde-oscuro ring-1 ring-pier-verde/30 hover:bg-pier-verde/5 ${PRESIONABLE}`}
                >
                  Seguir editando
                </button>
                <button
                  type="button"
                  onClick={onCerrar}
                  className={`${BOTON_CHICO} bg-red-700 text-white hover:bg-red-800 ${PRESIONABLE}`}
                >
                  Descartar
                </button>
              </div>
            </div>
          </Desplegable>

          {children !== undefined && children !== null && (
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>
          )}

          {pie && (
            <div className="shrink-0 border-t border-gray-100 px-5 py-4">
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{pie}</div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
