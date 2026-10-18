import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { obtenerContenido } from './api';
import { esIdBloque, resolverBloque } from './catalogo';
import type { BloquesSitio, ContenidoSitio, IdBloque } from './catalogo';
import { enviarAlPadre, ES_VISTA_PREVIA, leerMensajeAlIframe, MARGEN_ENCABEZADO } from './vistaPrevia';

// Contenido editable de las páginas públicas (Diseno_Editor_Sitio.md §3.1).
// Se monta en App.tsx alrededor de las rutas públicas y pide
// GET /api/contenido UNA vez; cada sección lee su bloque con useBloque.
// Sin conexión, o mientras llega, cada bloque usa su valor por defecto (lo
// que la página siempre mostró).
//
// En la vista previa del editor (iframe del mismo origen con ?editor=1)
// además recibe el borrador por postMessage, lleva a una sección, la resalta
// y avisa al editor cuándo está lista, a qué ruta navegó y qué sección se
// quiere editar (protocolo completo en vistaPrevia.ts).

type Valores = Readonly<Record<string, unknown>>;
type Fechas = Readonly<Record<string, string>>;

export interface EstadoContenidoSitio {
  /** Bloques publicados tal como llegaron de GET /api/contenido (incluye claves viejas) */
  contenido: ContenidoSitio;
  /** Fecha ISO de la última publicación de cada bloque guardado */
  actualizado: Fechas;
  /** true mientras llega la primera respuesta */
  cargando: boolean;
  /** Solo en vista previa: los bloques que el editor aún no publica */
  borrador: Valores;
  /** true dentro del iframe del editor */
  vistaPrevia: boolean;
  /** Sección que el editor pidió resaltar (vista previa) */
  resaltada: string | null;
  /** Pide al editor abrir el formulario de una sección (solo en vista previa) */
  editarSeccion: (seccion: string) => void;
}

const SIN_VALORES: Valores = Object.freeze({});
const SIN_FECHAS: Fechas = Object.freeze({});

// Sin proveedor (p. ej. una página pública montada fuera de App) todo cae
// en los valores por defecto
const Contexto = createContext<EstadoContenidoSitio>({
  contenido: SIN_VALORES,
  actualizado: SIN_FECHAS,
  cargando: false,
  borrador: SIN_VALORES,
  vistaPrevia: false,
  resaltada: null,
  editarSeccion: () => undefined,
});

/**
 * Borrador nuevo conservando el MISMO objeto en los bloques que no cambiaron:
 * el editor manda el borrador completo en cada tecla, y así solo se repinta
 * la sección que de verdad cambió (y no se reinician efectos como la galería 3D).
 */
function conservarIguales(previo: Valores, nuevos: Record<string, unknown>): Valores {
  const resultado: Record<string, unknown> = {};
  let cambio = false;
  for (const [id, valor] of Object.entries(nuevos)) {
    if (!esIdBloque(id)) continue;
    const anterior = previo[id];
    const igual = anterior !== undefined && JSON.stringify(anterior) === JSON.stringify(valor);
    resultado[id] = igual ? anterior : valor;
    if (!igual) cambio = true;
  }
  if (!cambio && Object.keys(resultado).length === Object.keys(previo).length) return previo;
  return resultado;
}

export const ContenidoSitioProvider = ({ children }: { children: ReactNode }) => {
  const [contenido, setContenido] = useState<Valores>(SIN_VALORES);
  const [actualizado, setActualizado] = useState<Fechas>(SIN_FECHAS);
  const [cargando, setCargando] = useState(true);
  const [borrador, setBorrador] = useState<Valores>(SIN_VALORES);
  const [resaltada, setResaltada] = useState<string | null>(null);
  const busqueda = useRef<number | undefined>(undefined);
  const { pathname } = useLocation();

  // Lo publicado, una sola vez para todas las páginas públicas
  useEffect(() => {
    const control = new AbortController();
    obtenerContenido({ signal: control.signal })
      .then((respuesta) => {
        setContenido(respuesta.contenido);
        setActualizado(respuesta.actualizado);
      })
      .catch(() => {
        // Sin conexión o servidor dormido: cada bloque usa su valor por defecto
      })
      .finally(() => {
        if (!control.signal.aborted) setCargando(false);
      });
    return () => control.abort();
  }, []);

  // Lleva a una sección; si la página aún carga (chunk diferido, datos) se
  // reintenta unos segundos hasta que aparezca
  const irASeccion = useCallback((seccion: string) => {
    window.clearTimeout(busqueda.current);
    let intentos = 0;
    const buscar = () => {
      const elemento = document.querySelector<HTMLElement>(`[data-seccion="${CSS.escape(seccion)}"]`);
      if (elemento) {
        const destino = elemento.getBoundingClientRect().top + window.scrollY - MARGEN_ENCABEZADO;
        const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: Math.max(0, destino), behavior: suave ? 'smooth' : 'auto' });
        return;
      }
      intentos += 1;
      if (intentos < 30) busqueda.current = window.setTimeout(buscar, 100);
    };
    buscar();
  }, []);

  // Vista previa: escuchar al editor y avisarle que la página está lista
  useEffect(() => {
    if (!ES_VISTA_PREVIA) return;
    const alMensaje = (evento: MessageEvent) => {
      const mensaje = leerMensajeAlIframe(evento);
      if (!mensaje) return;
      if (mensaje.tipo === 'pier-editor:borrador') {
        const bloques = mensaje.bloques;
        setBorrador((previo) => conservarIguales(previo, bloques));
      } else if (mensaje.tipo === 'pier-editor:ir-a') {
        irASeccion(mensaje.seccion);
      } else if (mensaje.tipo === 'pier-editor:resaltar') {
        setResaltada(mensaje.seccion);
      }
      // 'pier-editor:tema' lo atiende TemaProvider
    };
    window.addEventListener('message', alMensaje);
    enviarAlPadre({ tipo: 'pier-editor:lista' });
    return () => {
      window.removeEventListener('message', alMensaje);
      window.clearTimeout(busqueda.current);
    };
  }, [irASeccion]);

  // Vista previa: el editor sigue la página aunque se navegue dentro del iframe
  useEffect(() => {
    enviarAlPadre({ tipo: 'pier-editor:navego', ruta: pathname });
  }, [pathname]);

  const editarSeccion = useCallback((seccion: string) => {
    enviarAlPadre({ tipo: 'pier-editor:editar', seccion });
  }, []);

  const valor = useMemo<EstadoContenidoSitio>(
    () => ({ contenido, actualizado, cargando, borrador, vistaPrevia: ES_VISTA_PREVIA, resaltada, editarSeccion }),
    [contenido, actualizado, cargando, borrador, resaltada, editarSeccion],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
};

// Los hooks conviven con el Provider a propósito: son una unidad de contenido

/**
 * Valor de un bloque para pintarlo: borrador (solo en vista previa) ??
 * publicado ?? defecto, ya normalizado y completado. Devuelve el mismo
 * objeto mientras el bloque no cambie (seguro para dependencias de efectos).
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useBloque<K extends IdBloque>(id: K): BloquesSitio[K] {
  const { contenido, borrador } = useContext(Contexto);
  const valorBorrador = borrador[id];
  return useMemo(() => resolverBloque(id, contenido, valorBorrador), [id, contenido, valorBorrador]);
}

/** Estado general: cargando, fechas, vista previa, sección resaltada, editarSeccion */
// eslint-disable-next-line react-refresh/only-export-components
export const useContenidoSitio = (): EstadoContenidoSitio => useContext(Contexto);

/**
 * Fecha de la publicación más reciente entre varios bloques (p. ej. la
 * "Última actualización" de Legales). null si ninguno se ha guardado.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useUltimaActualizacion(ids: readonly IdBloque[]): Date | null {
  const { actualizado } = useContext(Contexto);
  let masReciente: number | null = null;
  for (const id of ids) {
    const fecha = actualizado[id];
    const tiempo = fecha ? Date.parse(fecha) : Number.NaN;
    if (!Number.isNaN(tiempo) && (masReciente === null || tiempo > masReciente)) masReciente = tiempo;
  }
  return masReciente === null ? null : new Date(masReciente);
}
