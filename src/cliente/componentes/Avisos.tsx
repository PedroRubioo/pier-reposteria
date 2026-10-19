import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { useAnchoMinimo } from '../movimiento/useAnchoMinimo';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';
import { PRESIONABLE } from '../movimiento/clases';
import { CURVA, DURACION, RESORTE } from '../movimiento/tokens';

// Un solo sistema de avisos para todo el cliente (antes cada página tenía
// su toast y sus temporizadores se pisaban). ProveedorAvisos va en
// LayoutCliente; las páginas avisan con useAvisos().avisar(...).
//
// - Región aria-live="polite" siempre montada, en portal a <body> (z-[70]).
// - Arriba y a lo ancho en teléfono; abajo a la derecha desde 640 px.
// - Hasta 3 a la vez; duran 3.5 s (5 s con acción) y se pausan con el
//   cursor o el foco. Cada temporizador se limpia al desmontar.
// - El contexto por defecto no hace nada: un componente montado fuera del
//   layout (la vista previa del personal) no se rompe.

export type TipoAviso = 'exito' | 'error' | 'info';

export interface OpcionesAviso {
  /** Un botón dentro del aviso, p. ej. «Deshacer» o «Ir al carrito» */
  accion?: { texto: string; alPulsar: () => void };
  /** Por defecto 3500 (5000 con acción) */
  duracionMs?: number;
}

export interface ApiAvisos {
  avisar: (texto: string, tipo?: TipoAviso, opciones?: OpcionesAviso) => void;
}

const ContextoAvisos = createContext<ApiAvisos>({ avisar: () => undefined });

/** avisar(texto, tipo = 'exito', opciones) */
// eslint-disable-next-line react-refresh/only-export-components
export const useAvisos = (): ApiAvisos => useContext(ContextoAvisos);

interface Aviso {
  id: number;
  texto: string;
  tipo: TipoAviso;
  accion?: OpcionesAviso['accion'];
  duracionMs: number;
}

const MAXIMO = 3;

export function ProveedorAvisos({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const siguiente = useRef(1);

  const quitar = useCallback((id: number) => {
    setAvisos((lista) => lista.filter((aviso) => aviso.id !== id));
  }, []);

  const avisar = useCallback((texto: string, tipo: TipoAviso = 'exito', opciones: OpcionesAviso = {}) => {
    const aviso: Aviso = {
      id: siguiente.current++,
      texto,
      tipo,
      accion: opciones.accion,
      duracionMs: opciones.duracionMs ?? (opciones.accion ? 5000 : 3500),
    };
    // El mismo texto otra vez reemplaza al anterior en lugar de apilarse
    setAvisos((lista) => [...lista.filter((a) => a.texto !== texto || a.tipo !== tipo), aviso].slice(-MAXIMO));
  }, []);

  const api = useMemo<ApiAvisos>(() => ({ avisar }), [avisar]);

  return (
    <ContextoAvisos.Provider value={api}>
      {children}
      <RegionAvisos avisos={avisos} onQuitar={quitar} />
    </ContextoAvisos.Provider>
  );
}

function RegionAvisos({ avisos, onQuitar }: { avisos: Aviso[]; onQuitar: (id: number) => void }) {
  const escritorio = useAnchoMinimo(640);
  // En teléfono (arriba) el más nuevo va primero; en escritorio (abajo), al final
  const ordenados = escritorio ? avisos : [...avisos].reverse();

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[5.5rem] z-[70] flex flex-col items-stretch gap-2 px-4 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:top-auto sm:w-96 sm:px-0"
    >
      <AnimatePresence initial={false}>
        {ordenados.map((aviso) => (
          <TarjetaAviso key={aviso.id} aviso={aviso} desdeAbajo={escritorio} onQuitar={onQuitar} />
        ))}
      </AnimatePresence>
    </div>,
    document.body,
  );
}

const ICONOS = {
  exito: { Icono: CheckCircle2, color: 'text-emerald-600' },
  error: { Icono: AlertCircle, color: 'text-red-700' },
  info: { Icono: Info, color: 'text-gray-500' },
} as const;

function TarjetaAviso({ aviso, desdeAbajo, onQuitar }: { aviso: Aviso; desdeAbajo: boolean; onQuitar: (id: number) => void }) {
  const [pausado, setPausado] = useState(false);
  const restante = useRef(aviso.duracionMs);
  const reducido = useMovimientoReducido();
  const { Icono, color } = ICONOS[aviso.tipo];

  // Cuenta regresiva que se detiene mientras el cursor o el foco están encima
  useEffect(() => {
    if (pausado) return;
    const inicio = Date.now();
    const temporizador = window.setTimeout(() => onQuitar(aviso.id), restante.current);
    return () => {
      window.clearTimeout(temporizador);
      restante.current = Math.max(800, restante.current - (Date.now() - inicio));
    };
  }, [pausado, aviso.id, onQuitar]);

  const desplazamiento = desdeAbajo ? 12 : -12;

  return (
    <motion.div
      // Los demás avisos se reacomodan (sin FLIP con movimiento reducido)
      layout={!reducido}
      initial={{ opacity: 0, y: desplazamiento }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: DURACION.corta, ease: CURVA.salida } }}
      transition={RESORTE.ui}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
      className="pointer-events-auto flex items-start gap-3 rounded-xl bg-white px-4 py-3 shadow-xl ring-1 ring-black/5"
    >
      <Icono size={18} aria-hidden="true" className={`mt-0.5 shrink-0 ${color}`} />
      <p className="min-w-0 flex-1 text-[14px] leading-snug text-gray-800">{aviso.texto}</p>
      {aviso.accion && (
        <button
          type="button"
          onClick={() => {
            aviso.accion?.alPulsar();
            onQuitar(aviso.id);
          }}
          className={`-my-1 -mr-1 h-8 shrink-0 rounded-lg px-2.5 text-[14px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
        >
          {aviso.accion.texto}
        </button>
      )}
    </motion.div>
  );
}
