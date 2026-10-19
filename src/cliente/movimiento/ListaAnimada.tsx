import { createContext, useContext } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CURVA, DURACION, RESORTE, retrasoEscalon } from './tokens';
import { useMovimientoReducido } from './useMovimientoReducido';

// Listas y rejillas animadas (Diseno_Panel_Cliente.md §2.3, punto 3).
//
// Una sola semántica de `clave`: cambia solo con la PÁGINA de la lista. Al
// cambiar, la lista vieja se desvanece completa y la nueva entra escalonada
// (AnimatePresence "wait" por fuera, con el contenedor key={clave}).
// Filtrar u ordenar NO cambia la clave: los elementos que salen usan su
// exit y los que quedan se reacomodan con layout (solo con 30 o menos
// pintados). Un refresco automático (mismas keys) no anima nada.
//
// Por dentro va AnimatePresence "popLayout" (sin propagate: al cambiar de
// página solo se desvanece el contenedor). popLayout saca al que sale con
// position: absolute medido respecto a su offsetParent: por eso el
// contenedor lleva `relative`, y ElementoAnimado pasa el `ref` que
// popLayout le pone (PopChild.mjs:49 y :87) a su raíz de motion.

type EtiquetaLista = 'ul' | 'ol' | 'div';
type EtiquetaElemento = 'li' | 'div' | 'article';

const CONTENEDORES = { ul: motion.ul, ol: motion.ol, div: motion.div } as const;
const ELEMENTOS = { li: motion.li, div: motion.div, article: motion.article } as const;

/** La etiqueta de la lista: dentro de ul/ol cada elemento es un li por defecto */
const ContextoLista = createContext<EtiquetaLista>('div');

export interface PropsListaAnimada {
  /** Por defecto 'div' */
  como?: EtiquetaLista;
  className?: string;
  /** Cambia SOLO con la página de la lista (p. ej. String(pagina)) */
  clave?: string;
  children: ReactNode;
}

export function ListaAnimada({ como = 'div', className, clave, children }: PropsListaAnimada): ReactElement {
  const Contenedor = CONTENEDORES[como] as typeof motion.div;
  return (
    <ContextoLista.Provider value={como}>
      <AnimatePresence mode="wait" initial={false}>
        <Contenedor
          key={clave ?? 'lista'}
          className={`relative ${className ?? ''}`}
          exit={{ opacity: 0, transition: { duration: DURACION.toque, ease: CURVA.salida } }}
        >
          <AnimatePresence mode="popLayout">{children}</AnimatePresence>
        </Contenedor>
      </AnimatePresence>
    </ContextoLista.Provider>
  );
}

export interface PropsElementoAnimado {
  /** Posición dentro de lo pintado (en un lote nuevo, como «Ver más», cuenta desde 0) */
  indice: number;
  /** Por defecto 'li' dentro de una lista ul/ol y 'div' en las demás */
  como?: EtiquetaElemento;
  /** Reacomodo de los hermanos con transform (FLIP). Solo con 30 o menos pintados */
  layout?: boolean;
  className?: string;
  children: ReactNode;
  id?: string;
  /** En React 19 es una prop: popLayout la usa para medir al que sale */
  ref?: Ref<HTMLElement>;
}

export function ElementoAnimado({ indice, como, layout = false, className, children, id, ref }: PropsElementoAnimado): ReactElement {
  const lista = useContext(ContextoLista);
  const reducido = useMovimientoReducido();
  const etiqueta = como ?? (lista === 'div' ? 'div' : 'li');
  const Elemento = ELEMENTOS[etiqueta] as typeof motion.div;

  return (
    <Elemento
      ref={ref as Ref<HTMLDivElement> | undefined}
      id={id}
      className={className}
      // "position": los hermanos se reacomodan sin deformar a los que
      // cambian de alto (p. ej. una tarjeta que despliega su detalle). Con
      // movimiento reducido no hay FLIP: cada uno salta a su lugar.
      layout={layout && !reducido ? 'position' : undefined}
      initial={{ opacity: 0, y: 10 }}
      animate={{
        opacity: 1,
        y: 0,
        transition: { duration: DURACION.media, ease: CURVA.entrada, delay: retrasoEscalon(indice) },
      }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: DURACION.corta, ease: CURVA.salida } }}
      transition={{ layout: RESORTE.ui }}
    >
      {children}
    </Elemento>
  );
}
