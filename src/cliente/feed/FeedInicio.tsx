import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertCircle, ArrowRight, CakeSlice, CheckCircle2, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { mensajeErrorFeed, pedirFeed } from './api';
import type { PublicacionFeed, RespuestaFeed, RespuestaPromociones, RespuestaSugerencias } from './tipos';
import { ESTADO_INICIAL, componerFeed, faseDe, feedIniciado, unirSinRepetir } from './estado';
import type { Aviso, CambioPublicacion, ElementoFeed, EstadoFeed, TipoAviso } from './estado';
import { borrarMemoria, guardarMemoria, leerMemoria } from './memoria';
import { aplicarPosicion, medirPosicion } from './posicion';
import type { PosicionFeed } from './posicion';
import TarjetaPublicacion from './TarjetaPublicacion';
import TarjetaPromocion from './TarjetaPromocion';
import BloqueSugerencias from './BloqueSugerencias';
import AvisoFeed from './AvisoFeed';
import { EsqueletoPublicacion, EsqueletoSugerencias } from './Esqueletos';

// Feed del inicio del cliente (estilo Facebook). Pide las promociones una
// vez y las publicaciones por páginas conforme se acerca el final (un
// centinela con IntersectionObserver). Al acabarse las publicaciones siguen
// las sugerencias y, al final, "Ya viste todo por hoy". Al irse a otra
// página guarda lo cargado y la posición, y al volver (antes de 10 min) lo
// restaura: abrir un producto y regresar no reinicia el feed.

/** Publicaciones por página (el servidor acepta de 1 a 20) */
const POR_PAGINA = 8;
/** El centinela pide lo siguiente con buena anticipación al final */
const MARGEN_CENTINELA = '0px 0px 1500px 0px';
/** Tiempo en que la posición restaurada se reacomoda si lo de arriba cambia de alto */
const VENTANA_RESTAURACION_MS = 2000;
/** Cualquiera de estos significa que la persona ya está moviendo la página */
const EVENTOS_DE_LA_PERSONA = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;

type EstadoPromociones = 'pendiente' | 'listas' | 'error';

const esCancelacion = (error: unknown): boolean => error instanceof DOMException && error.name === 'AbortError';

function ErrorDeCarga({ titulo, mensaje, onReintentar }: { titulo: string; mensaje: string; onReintentar: () => void }) {
  return (
    <div role="alert" className="mt-4 rounded-2xl bg-white px-6 py-8 text-center shadow-sm ring-1 ring-red-100">
      <AlertCircle size={28} className="mx-auto text-red-500" aria-hidden="true" />
      <p className="mt-2 font-semibold text-gray-800">{titulo}</p>
      <p className="mt-1 text-sm text-gray-600">{mensaje}</p>
      <button
        type="button"
        onClick={onReintentar}
        className="presionable mt-4 inline-flex items-center gap-2 rounded-full bg-pier-verde px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pier-verde-oscuro"
      >
        <RefreshCw size={16} aria-hidden="true" />
        Reintentar
      </button>
    </div>
  );
}

function FeedVacio() {
  return (
    <div className="anim-aparicion mb-4 rounded-2xl bg-white px-6 py-10 text-center shadow-sm ring-1 ring-black/5">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-pier-verde/10">
        <CakeSlice size={30} className="text-pier-verde-oscuro" aria-hidden="true" />
      </div>
      <h3 className="font-heading text-lg font-bold text-gray-900">Aún no hay publicaciones</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-gray-600">
        Muy pronto verás aquí lo nuevo de Pier: pasteles recién salidos del horno, novedades y promociones.
      </p>
    </div>
  );
}

function FinDelFeed() {
  return (
    <div className="anim-aparicion mt-4 rounded-2xl bg-white px-6 py-8 text-center shadow-sm ring-1 ring-black/5">
      <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-green-100">
        <CheckCircle2 size={28} className="text-green-700" aria-hidden="true" />
      </div>
      <h3 className="font-heading text-lg font-bold text-gray-900">Ya viste todo por hoy</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-gray-600">Vuelve pronto: aquí compartimos lo nuevo de Pier.</p>
      <Link
        to="/cliente/productos"
        className="presionable mt-5 inline-flex items-center gap-2 rounded-full bg-pier-verde px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pier-verde-oscuro"
      >
        Ver el catálogo
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}

export default function FeedInicio() {
  const { user } = useAuth();
  const usuario = user?.id !== undefined ? String(user.id) : (user?.email ?? '');
  const { pathname } = useLocation();
  const idTitulo = useId();

  // Si la persona vuelve antes de 10 min (p. ej. de ver un producto), el
  // feed sigue donde lo dejó: lo cargado, las promociones y la posición
  const [memoria] = useState(() => leerMemoria(usuario));
  const [estado, setEstado] = useState<EstadoFeed>(() => memoria?.estado ?? ESTADO_INICIAL);
  const [estadoPromos, setEstadoPromos] = useState<EstadoPromociones>(memoria ? 'listas' : 'pendiente');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);

  const estadoRef = useRef(estado);
  // Peticiones en curso. El turno cambia al desmontar: lo que seguía en
  // vuelo ya no toca el estado (StrictMode monta dos veces en desarrollo)
  const vuelo = useRef({ ocupado: false, turno: 0, controles: new Set<AbortController>() });
  const contenedorRef = useRef<HTMLDivElement>(null);
  const centinelaRef = useRef<HTMLDivElement>(null);
  const rutaPropia = useRef(pathname);
  /** Posición al irse a otra página (null mientras sigue aquí) */
  const salida = useRef<PosicionFeed | null>(null);

  useEffect(() => {
    estadoRef.current = estado;
  }, [estado]);

  const fase = faseDe(estado);
  const listo = feedIniciado(estado) && estadoPromos !== 'pendiente';
  const elementos = useMemo(() => componerFeed(estado), [estado]);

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
        const pagina = actual.pagina_sugerencias + 1;
        const respuesta = await pedir<RespuestaSugerencias>(`/sugerencias?pagina=${pagina}`);
        setEstado((previo) => ({
          ...previo,
          // Sin repetir: ni lo ya sugerido ni lo que ya salió como promoción
          sugerencias: unirSinRepetir(
            previo.sugerencias,
            respuesta.productos,
            previo.promociones.map((promocion) => promocion.producto.id),
          ),
          pagina_sugerencias: pagina,
          sugerencias_terminadas: !respuesta.hay_mas || respuesta.productos.length === 0,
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

  const cargarPromociones = useCallback(async () => {
    const enCurso = vuelo.current;
    const turno = enCurso.turno;
    setEstadoPromos('pendiente');
    try {
      const { promociones } = await pedir<RespuestaPromociones>('/promociones');
      setEstado((previo) => ({ ...previo, promociones: unirSinRepetir([], promociones) }));
      setEstadoPromos('listas');
    } catch (err) {
      // Sin promociones el feed sigue igual: no amerita un error en pantalla
      if (turno === enCurso.turno && !esCancelacion(err)) setEstadoPromos('error');
    }
  }, [pedir]);

  // Primera carga (si no se restauró de la memoria): promociones y la
  // primera página a la vez; se pinta cuando llegan las dos
  useEffect(() => {
    if (feedIniciado(estadoRef.current)) return;
    void cargarPromociones();
    void cargarMas();
  }, [cargarPromociones, cargarMas]);

  // Centinela al final de la lista: al acercarse, pide lo siguiente. Se
  // vuelve a observar tras cada carga; si sigue a la vista, pide otra vez
  const puedeCargar = listo && !cargando && !error && fase !== 'fin';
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
  // el scroll: este efecto de layout corre antes que el de TransicionPagina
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
  // (el pedido en curso, las fuentes) puede llegar después y empujar el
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

  const avisar = useCallback((texto: string, tipo: TipoAviso) => {
    setAviso({ id: Date.now(), texto, tipo });
  }, []);

  useEffect(() => {
    if (!aviso) return;
    const temporizador = window.setTimeout(() => setAviso(null), 3500);
    return () => window.clearTimeout(temporizador);
  }, [aviso]);

  const actualizarPublicacion = useCallback((id: number, cambio: CambioPublicacion) => {
    setEstado((previo) => ({
      ...previo,
      publicaciones: previo.publicaciones.map((p: PublicacionFeed) => (p.id === id ? { ...p, ...cambio(p) } : p)),
    }));
  }, []);

  const quitarPublicacion = useCallback((id: number) => {
    setEstado((previo) => ({ ...previo, publicaciones: previo.publicaciones.filter((p) => p.id !== id) }));
  }, []);

  const reintentar = () => {
    if (!feedIniciado(estado) && estadoPromos === 'error') void cargarPromociones();
    void cargarMas();
  };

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
      case 'promocion':
        return <TarjetaPromocion promocion={elemento.promocion} posicion={posicion} onAviso={avisar} />;
      case 'sugerencias':
        return (
          <BloqueSugerencias productos={elemento.productos} conTitulo={elemento.primero} posicion={posicion} onAviso={avisar} />
        );
    }
  };

  return (
    <section aria-labelledby={idTitulo} className="mt-8">
      <h2 id={idTitulo} className="mb-3 px-1 font-heading text-xl font-bold text-gray-900 sm:text-2xl">
        Novedades de Pier
      </h2>

      {!listo ? (
        error ? (
          <ErrorDeCarga titulo="No pudimos cargar las novedades" mensaje={error} onReintentar={reintentar} />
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

          <div ref={contenedorRef} role="feed" aria-busy={cargando} aria-labelledby={idTitulo} className="space-y-4">
            {elementos.map((elemento, i) => (
              <div key={elemento.clave} data-ancla={elemento.clave} className="anim-aparicion">
                {pintar(elemento, i + 1)}
              </div>
            ))}
          </div>

          {cargando && (
            <div role="status" className="mt-4">
              <span className="sr-only">{fase === 'sugerencias' ? 'Cargando sugerencias…' : 'Cargando más publicaciones…'}</span>
              {fase === 'sugerencias' ? <EsqueletoSugerencias /> : <EsqueletoPublicacion />}
            </div>
          )}

          {error && <ErrorDeCarga titulo="No pudimos cargar más" mensaje={error} onReintentar={reintentar} />}

          {/* Navegadores sin IntersectionObserver: se carga a mano */}
          {!hayObservador && puedeCargar && (
            <button
              type="button"
              onClick={() => void cargarMas()}
              className="presionable mt-4 w-full rounded-2xl bg-white py-3 text-sm font-semibold text-pier-verde-oscuro shadow-sm ring-1 ring-black/5 hover:bg-pier-verde/5"
            >
              Ver más
            </button>
          )}

          {fase === 'fin' && <FinDelFeed />}
        </>
      )}

      <div ref={centinelaRef} aria-hidden="true" className="h-px" />
      <AvisoFeed aviso={aviso} />
    </section>
  );
}
