import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAvisos } from '../componentes/Avisos';
import { EstadoError } from '../componentes/EstadoError';
import { Aparecer } from '../movimiento/Aparecer';
import { ElementoAnimado } from '../movimiento/ListaAnimada';
import { BOTON_PRIMARIO, BOTON_SECUNDARIO, TARJETA, TITULO_SECCION } from '../movimiento/clases';
import { ESCALON } from '../movimiento/tokens';
import { mensajeErrorFeed, pedirFeed } from './api';
import type { ProductoSugerido, PublicacionFeed, RespuestaFeed, RespuestaSugerencias } from './tipos';
import { ESTADO_INICIAL, componerFeed, faseDe, feedIniciado, unirSinRepetir } from './estado';
import type { CambioPublicacion, ElementoFeed, EstadoFeed } from './estado';
import { borrarMemoria, guardarMemoria, leerMemoria } from './memoria';
import { aplicarPosicion, medirPosicion } from './posicion';
import type { PosicionFeed } from './posicion';
import TarjetaPublicacion from './TarjetaPublicacion';
import BloqueSugerencias from './BloqueSugerencias';
import { EsqueletoPublicacion, EsqueletoSugerencias } from './Esqueletos';

// Feed del inicio del cliente (estilo Facebook). Pide las publicaciones por
// páginas conforme se acerca el final (un centinela con IntersectionObserver).
// Al acabarse siguen las sugerencias y, al final, "Ya viste todo por hoy".
// Las promociones ya no se intercalan: el Inicio las muestra arriba o al
// lado, y las sugerencias no repiten los productos que el Inicio ya tiene a
// la vista (excluirIds). Al irse a otra página guarda lo cargado y la
// posición, y al volver (antes de 10 min) lo restaura sin animarlo: abrir un
// producto y regresar no reinicia el feed. Cada página nueva entra con sus
// primeras tarjetas escalonadas.

/** Publicaciones por página (el servidor acepta de 1 a 20) */
const POR_PAGINA = 8;
/** El centinela pide lo siguiente con buena anticipación al final */
const MARGEN_CENTINELA = '0px 0px 1500px 0px';
/** Tiempo en que la posición restaurada se reacomoda si lo de arriba cambia de alto */
const VENTANA_RESTAURACION_MS = 2000;
/** Cualquiera de estos significa que la persona ya está moviendo la página */
const EVENTOS_DE_LA_PERSONA = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
/** Tarjetas de cada página nueva que entran escalonadas (son altas: más no se alcanzan a ver) */
const ESCALONADAS_POR_PAGINA = 3;

const esCancelacion = (error: unknown): boolean => error instanceof DOMException && error.name === 'AbortError';

interface Props {
  /**
   * Productos que el Inicio ya muestra (promociones, lo más pedido, pide de
   * nuevo, te podría gustar): las sugerencias no los repiten. Mientras sea
   * null el feed pinta publicaciones pero no pide la primera página de
   * sugerencias. Lo que cambie después solo se excluye de las páginas siguientes.
   */
  excluirIds: readonly number[] | null;
  /** Descuento vigente por producto: el precio de las sugerencias es el que cobra el carrito */
  descuentos?: ReadonlyMap<number, number>;
}

function FeedVacio() {
  return (
    <Aparecer className={`mb-4 px-6 py-8 text-center ${TARJETA}`}>
      <h3 className="font-heading text-lg font-semibold text-gray-900">Aún no hay publicaciones</h3>
      <p className="mx-auto mt-1 max-w-sm text-[15px] text-gray-700">
        Cuando Pier publique fotos, novedades o avisos, los verás aquí.
      </p>
    </Aparecer>
  );
}

function FinDelFeed() {
  return (
    <Aparecer className={`mt-4 px-6 py-8 text-center ${TARJETA}`}>
      <h3 className="font-heading text-lg font-semibold text-gray-900">Ya viste todo por hoy</h3>
      <p className="mx-auto mt-1 max-w-sm text-[15px] text-gray-700">Vuelve pronto: aquí compartimos lo nuevo de Pier.</p>
      <Link to="/cliente/productos" className={`group mt-5 ${BOTON_PRIMARIO}`}>
        Ver el catálogo
        <ArrowRight
          size={16}
          aria-hidden="true"
          className="transition-transform duration-150 ease-out motion-safe:group-hover:translate-x-1"
        />
      </Link>
    </Aparecer>
  );
}

export default function FeedInicio({ excluirIds, descuentos }: Props) {
  const { user } = useAuth();
  const { avisar } = useAvisos();
  const usuario = user?.id !== undefined ? String(user.id) : (user?.email ?? '');
  const { pathname } = useLocation();
  const idTitulo = useId();

  // Si la persona vuelve antes de 10 min (p. ej. de ver un producto), el
  // feed sigue donde lo dejó: lo cargado y la posición
  const [memoria] = useState(() => leerMemoria(usuario));
  const [estado, setEstado] = useState<EstadoFeed>(() => memoria?.estado ?? ESTADO_INICIAL);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const estadoRef = useRef(estado);
  // Lo último que mandó el Inicio; se declara antes que el centinela para
  // que este ya lo lea actualizado
  const excluirRef = useRef(excluirIds);
  // Peticiones en curso. El turno cambia al desmontar: lo que seguía en
  // vuelo ya no toca el estado (StrictMode monta dos veces en desarrollo)
  const vuelo = useRef({ ocupado: false, turno: 0, controles: new Set<AbortController>() });
  const contenedorRef = useRef<HTMLDivElement>(null);
  const centinelaRef = useRef<HTMLDivElement>(null);
  const rutaPropia = useRef(pathname);
  /** Posición al irse a otra página (null mientras sigue aquí) */
  const salida = useRef<PosicionFeed | null>(null);
  /** Elementos ya pintados: los de una página nueva cuentan su escalón desde 0 */
  const pintados = useRef(0);

  useEffect(() => {
    estadoRef.current = estado;
  }, [estado]);

  useEffect(() => {
    excluirRef.current = excluirIds;
  }, [excluirIds]);

  const fase = faseDe(estado);
  const listo = feedIniciado(estado);
  const elementos = useMemo(() => componerFeed(estado), [estado]);

  useEffect(() => {
    pintados.current = elementos.length;
  }, [elementos]);

  /** GET al feed que se cancela solo si la página se desmonta */
  const pedir = useCallback(async <T,>(ruta: string): Promise<T> => {
    const { controles } = vuelo.current;
    const control = new AbortController();
    controles.add(control);
    try {
      return await pedirFeed<T>(ruta, { signal: control.signal });
    } finally {
      controles.delete(control);
    }
  }, []);

  useEffect(() => {
    const enCurso = vuelo.current;
    return () => {
      enCurso.turno += 1;
      enCurso.ocupado = false;
      enCurso.controles.forEach((control) => control.abort());
    };
  }, []);

  const cargarMas = useCallback(async () => {
    const enCurso = vuelo.current;
    const actual = estadoRef.current;
    const faseActual = faseDe(actual);
    if (enCurso.ocupado || salida.current || faseActual === 'fin') return;
    // Sin saber qué productos ya están a la vista, las sugerencias esperan
    if (faseActual === 'sugerencias' && excluirRef.current === null) return;
    enCurso.ocupado = true;
    const turno = enCurso.turno;
    setCargando(true);
    setError(null);
    try {
      if (faseActual === 'publicaciones') {
        const parametros = new URLSearchParams({ limite: String(POR_PAGINA) });
        if (actual.siguiente) {
          parametros.set('antes', actual.siguiente.antes);
          parametros.set('antes_id', String(actual.siguiente.antes_id));
        }
        const respuesta = await pedir<RespuestaFeed>(`/feed?${parametros.toString()}`);
        setEstado((previo) => ({
          ...previo,
          publicaciones: unirSinRepetir(previo.publicaciones, respuesta.publicaciones),
          siguiente: respuesta.siguiente,
          feed_terminado: respuesta.siguiente === null || respuesta.publicaciones.length === 0,
        }));
      } else {
        const excluir = excluirRef.current ?? [];
        let pagina = actual.pagina_sugerencias;
        let hayMas = true;
        let nuevos: ProductoSugerido[] = [];
        // Sin repetir lo ya sugerido ni lo que el Inicio ya muestra. Si una
        // página queda vacía al quitarlo y hay más, se pide la siguiente
        do {
          pagina += 1;
          const respuesta = await pedir<RespuestaSugerencias>(`/sugerencias?pagina=${pagina}`);
          hayMas = respuesta.hay_mas && respuesta.productos.length > 0;
          nuevos = unirSinRepetir(nuevos, respuesta.productos, [
            ...excluir,
            ...estadoRef.current.sugerencias.map((producto) => producto.id),
          ]);
        } while (nuevos.length === 0 && hayMas);
        setEstado((previo) => ({
          ...previo,
          // Lo ya pintado se queda: solo se agrega lo nuevo
          sugerencias: unirSinRepetir(previo.sugerencias, nuevos, excluir),
          pagina_sugerencias: pagina,
          sugerencias_terminadas: !hayMas,
        }));
      }
    } catch (err) {
      if (turno === enCurso.turno && !esCancelacion(err)) setError(mensajeErrorFeed(err));
    } finally {
      if (turno === enCurso.turno) {
        enCurso.ocupado = false;
        setCargando(false);
      }
    }
  }, [pedir]);

  // Primera carga (si no se restauró de la memoria)
  useEffect(() => {
    if (feedIniciado(estadoRef.current)) return;
    void cargarMas();
  }, [cargarMas]);

  // Centinela al final de la lista: al acercarse, pide lo siguiente. Se
  // vuelve a observar tras cada carga (y cuando llegan los productos que se
  // excluyen); si sigue a la vista, pide otra vez
  const esperaExcluidos = fase === 'sugerencias' && excluirIds === null;
  const puedeCargar = listo && !cargando && !error && fase !== 'fin' && !esperaExcluidos;
  const hayObservador = typeof IntersectionObserver !== 'undefined';
  useEffect(() => {
    const centinela = centinelaRef.current;
    if (!puedeCargar || !hayObservador || !centinela) return;
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((entrada) => entrada.isIntersecting)) void cargarMas();
      },
      { rootMargin: MARGEN_CENTINELA },
    );
    observador.observe(centinela);
    return () => observador.disconnect();
  }, [puedeCargar, hayObservador, cargarMas]);

  // Al ir a otra página se mide la posición ANTES de que la transición suba
  // el scroll (TransicionCliente lo sube al terminar la salida)
  useLayoutEffect(() => {
    if (pathname !== rutaPropia.current && !salida.current) {
      salida.current = medirPosicion(contenedorRef.current);
    }
  }, [pathname]);

  // Y al desmontarse (ya en la otra página) se guarda todo para la vuelta
  useEffect(() => {
    return () => {
      const posicion = salida.current;
      const actual = estadoRef.current;
      if (posicion && feedIniciado(actual)) guardarMemoria(usuario, { estado: actual, posicion });
    };
  }, [usuario]);

  // Vuelta con memoria: se regresa a la tarjeta donde se quedó. Lo de arriba
  // (el estado del pedido, las fuentes) puede llegar después y empujar el
  // feed, así que se reacomoda hasta que la persona mueva la página
  useLayoutEffect(() => {
    if (!memoria) return;
    borrarMemoria();
    const contenedor = contenedorRef.current;
    const reacomodar = () => aplicarPosicion(memoria.posicion, contenedor);
    reacomodar();

    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => reacomodar());
    observador?.observe(document.body);
    let limite = 0;
    const detener = () => {
      observador?.disconnect();
      window.clearTimeout(limite);
      EVENTOS_DE_LA_PERSONA.forEach((evento) => window.removeEventListener(evento, detener));
    };
    EVENTOS_DE_LA_PERSONA.forEach((evento) => window.addEventListener(evento, detener, { passive: true }));
    limite = window.setTimeout(detener, VENTANA_RESTAURACION_MS);
    return detener;
  }, [memoria]);

  const actualizarPublicacion = useCallback((id: number, cambio: CambioPublicacion) => {
    setEstado((previo) => ({
      ...previo,
      publicaciones: previo.publicaciones.map((p: PublicacionFeed) => (p.id === id ? { ...p, ...cambio(p) } : p)),
    }));
  }, []);

  const quitarPublicacion = useCallback((id: number) => {
    setEstado((previo) => ({ ...previo, publicaciones: previo.publicaciones.filter((p) => p.id !== id) }));
  }, []);

  const pintar = (elemento: ElementoFeed, posicion: number) => {
    switch (elemento.tipo) {
      case 'publicacion':
        return (
          <TarjetaPublicacion
            publicacion={elemento.publicacion}
            posicion={posicion}
            onActualizar={actualizarPublicacion}
            onQuitar={quitarPublicacion}
            onAviso={avisar}
          />
        );
      case 'sugerencias':
        return (
          <BloqueSugerencias
            productos={elemento.productos}
            conTitulo={elemento.primero}
            posicion={posicion}
            descuentos={descuentos}
          />
        );
    }
  };

  return (
    <section aria-labelledby={idTitulo} className="mt-8">
      <h2 id={idTitulo} className={`mb-3 px-1 ${TITULO_SECCION}`}>
        Novedades de Pier
      </h2>

      {!listo ? (
        error ? (
          <EstadoError titulo="No pudimos cargar las novedades" mensaje={error} onReintentar={() => void cargarMas()} />
        ) : (
          <div role="status" className="space-y-4">
            <span className="sr-only">Cargando novedades…</span>
            <EsqueletoPublicacion />
            <EsqueletoPublicacion />
          </div>
        )
      ) : (
        <>
          {estado.feed_terminado && estado.publicaciones.length === 0 && <FeedVacio />}

          <div ref={contenedorRef} role="feed" aria-busy={cargando} aria-labelledby={idTitulo} className="relative space-y-4">
            {/* El feed restaurado de la memoria ya se había visto: no se anima */}
            <AnimatePresence initial={!memoria}>
              {elementos.map((elemento, i) => {
                const enPagina = i - pintados.current;
                return (
                  <ElementoAnimado
                    key={elemento.clave}
                    indice={enPagina >= 0 && enPagina < ESCALONADAS_POR_PAGINA ? enPagina : ESCALON.maximo}
                  >
                    <div data-ancla={elemento.clave}>{pintar(elemento, i + 1)}</div>
                  </ElementoAnimado>
                );
              })}
            </AnimatePresence>
          </div>

          {cargando && (
            <div role="status" className="mt-4">
              <span className="sr-only">{fase === 'sugerencias' ? 'Cargando sugerencias…' : 'Cargando más publicaciones…'}</span>
              {fase === 'sugerencias' ? <EsqueletoSugerencias /> : <EsqueletoPublicacion />}
            </div>
          )}

          {error && (
            <div className="mt-4">
              <EstadoError titulo="No pudimos cargar más" mensaje={error} onReintentar={() => void cargarMas()} />
            </div>
          )}

          {/* Navegadores sin IntersectionObserver: se carga a mano */}
          {!hayObservador && puedeCargar && (
            <button type="button" onClick={() => void cargarMas()} className={`mt-4 w-full ${BOTON_SECUNDARIO}`}>
              Ver más
            </button>
          )}

          {fase === 'fin' && <FinDelFeed />}
        </>
      )}

      <div ref={centinelaRef} aria-hidden="true" className="h-px" />
    </section>
  );
}
