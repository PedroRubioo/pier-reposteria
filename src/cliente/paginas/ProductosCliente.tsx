import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigationType, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import BotonBusquedaVoz from '../../components/BotonBusquedaVoz';
import { vozDisponible } from '../../hooks/useBusquedaPorVoz';
import { registrarBusqueda } from '../../utils/demandaNoAtendida';
import { obtenerIdsFavoritos } from '../api/favoritos';
import { obtenerPromocionesActivas } from '../api/promociones';
import { useRecurso } from '../api/useRecurso';
import { obtenerCategorias, obtenerFiltros, obtenerProductos } from '../catalogo/api';
import { AvisoParcial } from '../catalogo/AvisoParcial';
import {
  ORDENES,
  POR_PAGINA,
  SIN_FILTROS,
  armarCatalogo,
  contarFiltros,
  filtrarCatalogo,
  filtrosRecordados,
  leerOrden,
  limitesPrecio,
  lugaresDe,
  pideRestaurar,
  recordarCatalogo,
} from '../catalogo/filtros';
import type { FiltrosLocales, Orden } from '../catalogo/filtros';
import type { OpcionGrupo } from '../catalogo/GrupoOpciones';
import { PanelFiltros } from '../catalogo/PanelFiltros';
import { Paginacion } from '../catalogo/Paginacion';
import { PestanasCategorias } from '../catalogo/PestanasCategorias';
import { EncabezadoPagina } from '../componentes/EncabezadoPagina';
import { Esqueleto } from '../componentes/Esqueleto';
import { EstadoError } from '../componentes/EstadoError';
import { EstadoVacio } from '../componentes/EstadoVacio';
import { TarjetaProducto } from '../componentes/TarjetaProducto';
import { CONTENEDOR } from '../layout/contenedor';
import { Aparecer } from '../movimiento/Aparecer';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { CAMPO, ETIQUETA_CAMPO, PRESIONABLE, TARJETA } from '../movimiento/clases';
import { Dialogo } from '../movimiento/Dialogo';
import { ElementoAnimado, ListaAnimada } from '../movimiento/ListaAnimada';
import { NumeroAnimado } from '../movimiento/NumeroAnimado';
import { RESORTE } from '../movimiento/tokens';
import { useAnchoMinimo } from '../movimiento/useAnchoMinimo';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';
import { legible, normalizarTexto } from '../utilidades/texto';

// Catálogo del cliente (Diseno_Panel_Cliente.md §4.2).
// - Cinco cargas independientes (productos, categorías, filtros, favoritos y
//   promociones), cada una con su error, y refresco silencioso cada 60 s.
// - Categoría, búsqueda, orden y página viven en la URL (atajos del Inicio y
//   «Atrás» los conservan); sabor, tamaño, tipo y precio, en la página.
//   Filtrar es local: nunca vuelve a pedir nada al servidor.
// - El precio que se ve, se filtra y se ordena es el del cobro
//   (precioConDescuento con la promoción vigente).

const REFRESCO_MS = 60_000;
/** Lo más que la rejilla espera a las promociones antes de pintarse sin ellas (como el Inicio) */
const ESPERA_PROMOCIONES_MS = 1500;
const RUTA_CATALOGO = '/cliente/productos';
/** Valor de «Todas» en las categorías (sin ?categoria=) */
const TODAS = '';
const REJILLA = 'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4 min-[1800px]:grid-cols-5';

export default function ProductosCliente() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const tipoNavegacion = useNavigationType();
  const escritorio = useAnchoMinimo(1024);
  const reducido = useMovimientoReducido();
  const inicioRejilla = useRef<HTMLDivElement>(null);

  const productos = useRecurso(obtenerProductos, [], { refrescoMs: REFRESCO_MS });
  const categorias = useRecurso(obtenerCategorias, [], { refrescoMs: REFRESCO_MS });
  const opcionesFiltro = useRecurso(obtenerFiltros, [], { refrescoMs: REFRESCO_MS });
  const favoritos = useRecurso(obtenerIdsFavoritos, [], { refrescoMs: REFRESCO_MS });
  const promociones = useRecurso(obtenerPromocionesActivas, [], { refrescoMs: REFRESCO_MS });

  // La rejilla aparece una sola vez y ya en el orden «Destacados» (con
  // promoción primero): sigue en esqueleto hasta que respondan productos y
  // promociones, o hasta 1.5 s si las promociones tardan o fallan. Si llegan
  // después, solo cambian el precio y la insignia (el orden queda fijo: ordenFijo)
  const [esperaVencida, setEsperaVencida] = useState(false);
  useEffect(() => {
    const temporizador = window.setTimeout(() => setEsperaVencida(true), ESPERA_PROMOCIONES_MS);
    return () => window.clearTimeout(temporizador);
  }, []);
  const rejillaLista = productos.datos !== null && (esperaVencida || !promociones.cargando);

  // ── Lo que dice la URL ──
  const categoria = params.get('categoria') ?? TODAS;
  const q = (params.get('q') ?? '').trim();
  const orden = leerOrden(params.get('orden'));
  const paginaPedida = Math.max(1, Number.parseInt(params.get('pagina') ?? '', 10) || 1);

  const [busqueda, setBusqueda] = useState(q);
  // «Atrás» (o «← Productos» desde un producto) regresa con los mismos filtros
  const [filtros, setFiltros] = useState<FiltrosLocales>(() =>
    tipoNavegacion === 'POP' || pideRestaurar(location.state) ? filtrosRecordados() : SIN_FILTROS,
  );
  const [hojaAbierta, setHojaAbierta] = useState(false);
  const [favoritosCambiados, setFavoritosCambiados] = useState<Record<number, boolean>>({});
  if (escritorio && hojaAbierta) setHojaAbierta(false);

  const cambiarParams = useCallback(
    (cambios: Record<string, string | null>, reiniciarPagina = true) => {
      setParams(
        (previos) => {
          const nuevos = new URLSearchParams(previos);
          for (const [clave, valor] of Object.entries(cambios)) {
            if (valor === null || valor === '') nuevos.delete(clave);
            else nuevos.set(clave, valor);
          }
          if (reiniciarPagina) nuevos.delete('pagina');
          return nuevos;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  // Mientras sale (la transición la deja montada un momento), la URL ya es la de la página
  // nueva: no se escribe en ella ni se pisa lo guardado para «Atrás»
  const enCatalogo = location.pathname === RUTA_CATALOGO;

  // La búsqueda filtra al escribir; ?q= se actualiza al dejar de escribir
  useEffect(() => {
    const termino = busqueda.trim();
    if (!enCatalogo || termino === q) return;
    const temporizador = window.setTimeout(() => cambiarParams({ q: termino || null }), 350);
    return () => window.clearTimeout(temporizador);
  }, [busqueda, q, cambiarParams, enCatalogo]);

  useEffect(() => {
    if (enCatalogo) recordarCatalogo(filtros, location.search);
  }, [filtros, location.search, enCatalogo]);

  // ── Datos armados ──
  const catalogo = useMemo(
    () => armarCatalogo(productos.datos ?? [], promociones.datos ?? []),
    [productos.datos, promociones.datos],
  );
  const limites = useMemo(() => limitesPrecio(catalogo), [catalogo]);

  const opcionesCategoria = useMemo<OpcionGrupo[]>(() => {
    const conteo = new Map<string, number>();
    for (const producto of catalogo) conteo.set(producto.categoria, (conteo.get(producto.categoria) ?? 0) + 1);
    const activas = (categorias.datos ?? [])
      .filter((c) => c.activo)
      .map((c) => {
        const nombre = legible(c.nombre);
        return { valor: nombre, texto: nombre, detalle: conteo.get(normalizarTexto(nombre)) ?? 0 };
      })
      // Sin productos a la venta, una categoría solo llevaría a una página vacía
      .filter((opcion) => productos.datos === null || opcion.detalle > 0);
    return [{ valor: TODAS, texto: 'Todas', detalle: catalogo.length }, ...activas];
  }, [catalogo, categorias.datos, productos.datos]);

  // La categoría de la URL aunque llegue sin acentos o en minúsculas («cafeteria»)
  const categoriaElegida =
    opcionesCategoria.find((opcion) => normalizarTexto(opcion.valor) === normalizarTexto(categoria))?.valor ?? categoria;

  // El orden con que se pintó la rejilla se queda fijo: lo que llega después
  // (promociones tardías, refrescos) cambia precio, insignia y existencias sin
  // reacomodar tarjetas (§2.6). Se vuelve a ordenar con una acción de la
  // persona (búsqueda, categoría, filtros u orden) o en la siguiente carga;
  // cambiar de página no reordena, para que las páginas no repitan productos
  const criteriosOrden = JSON.stringify([orden, busqueda.trim(), categoria, filtros]);
  const [ordenFijo, setOrdenFijo] = useState<{ criterios: string; lugares: ReadonlyMap<number, number> } | null>(null);
  if (rejillaLista && ordenFijo?.criterios !== criteriosOrden) {
    setOrdenFijo({ criterios: criteriosOrden, lugares: lugaresDe(catalogo, orden) });
  }
  const lugares = ordenFijo?.lugares;

  const visibles = useMemo(
    () => filtrarCatalogo(catalogo, { busqueda, categoria, filtros, orden }, lugares),
    [catalogo, busqueda, categoria, filtros, orden, lugares],
  );
  const totalPaginas = Math.max(1, Math.ceil(visibles.length / POR_PAGINA));
  // Mientras ?q= alcanza a lo escrito, se ve la primera página de los resultados nuevos
  const pagina = busqueda.trim() !== q ? 1 : Math.min(paginaPedida, totalPaginas);
  const deLaPagina = visibles.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);

  const idsFavoritos = useMemo(() => new Set(favoritos.datos ?? []), [favoritos.datos]);
  const numFiltros = contarFiltros(filtros);
  const hayCriterios = numFiltros > 0 || busqueda.trim() !== '' || categoria !== TODAS;

  // Lo que la gente busca se registra una vez por término, con cuántos resultados obtuvo
  const ultimaRegistrada = useRef(q);
  const cargado = productos.datos !== null;
  useEffect(() => {
    const termino = busqueda.trim();
    if (termino.length < 2 || !cargado || termino === ultimaRegistrada.current) return;
    const temporizador = window.setTimeout(() => {
      ultimaRegistrada.current = termino;
      registrarBusqueda(termino, visibles.length);
    }, 1200);
    return () => window.clearTimeout(temporizador);
  }, [busqueda, visibles.length, cargado]);

  // ── Acciones ──
  const cambiarFiltros = (nuevos: FiltrosLocales) => {
    setFiltros(nuevos);
    if (params.has('pagina')) cambiarParams({});
  };
  const cambiarCategoria = (valor: string) => cambiarParams({ categoria: valor || null });
  const cambiarOrden = (valor: Orden) => cambiarParams({ orden: valor === 'destacados' ? null : valor });
  const quitarFiltros = () => {
    setFiltros(SIN_FILTROS);
    setBusqueda('');
    cambiarParams({ categoria: null, q: null });
  };
  const irAPagina = (n: number) => {
    cambiarParams({ pagina: n <= 1 ? null : String(n) }, false);
    inicioRejilla.current?.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'start' });
  };

  const numCategorias = opcionesCategoria.length - 1;
  const detalle = productos.datos
    ? `${catalogo.length} ${catalogo.length === 1 ? 'producto' : 'productos'}${
        categorias.datos ? ` · ${numCategorias} ${numCategorias === 1 ? 'categoría' : 'categorías'}` : ''
      }`
    : undefined;

  const panelLateral = (
    <PanelFiltros
      variante="lateral"
      opciones={opcionesFiltro.datos}
      errorOpciones={opcionesFiltro.error}
      onReintentarOpciones={opcionesFiltro.recargar}
      filtros={filtros}
      onFiltros={cambiarFiltros}
      limites={limites}
      categorias={categorias.datos ? { opciones: opcionesCategoria, valor: categoriaElegida, onCambio: cambiarCategoria } : undefined}
    />
  );

  const avisos = (
    <>
      {promociones.error && (
        <AvisoParcial
          className="mb-3"
          texto="No pudimos revisar las promociones de hoy: si un producto tiene descuento, lo verás en tu carrito."
          onReintentar={promociones.recargar}
        />
      )}
      {favoritos.error && (
        <AvisoParcial className="mb-3" texto="No pudimos cargar tus favoritos." onReintentar={favoritos.recargar} />
      )}
    </>
  );

  const resultados = (
    <div ref={inicioRejilla} className="scroll-mt-52 lg:scroll-mt-28">
      <h2 className="sr-only">Resultados</h2>
      {productos.error && !productos.datos ? (
        <EstadoError titulo="No pudimos cargar los productos" mensaje={productos.error} onReintentar={productos.recargar} />
      ) : !rejillaLista ? (
        <>
          <p role="status" className="sr-only">
            Cargando productos
          </p>
          <ul className={REJILLA} aria-hidden="true">
            {Array.from({ length: POR_PAGINA }, (_, i) => (
              <li key={i} className={`${TARJETA} overflow-hidden`}>
                <Esqueleto className="aspect-square w-full rounded-none" />
                <div className="space-y-2 p-3 sm:p-4">
                  <Esqueleto className="h-3 w-1/2 rounded" />
                  <Esqueleto className="h-4 w-4/5 rounded" />
                  <div className="flex items-end justify-between pt-2">
                    <Esqueleto className="h-5 w-16 rounded" />
                    <Esqueleto className="h-11 w-11 rounded-full" />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : catalogo.length === 0 ? (
        <EstadoVacio titulo="Por ahora no hay productos a la venta" texto="Vuelve más tarde: la sucursal los publica aquí." />
      ) : visibles.length === 0 ? (
        <EstadoVacio
          titulo="No encontramos productos con esos filtros"
          texto={busqueda.trim() ? `Nada coincide con «${busqueda.trim()}» y los filtros elegidos.` : 'Prueba con otra categoría o quita algún filtro.'}
          accion={{ texto: 'Quitar filtros', alPulsar: quitarFiltros }}
        />
      ) : (
        <>
          <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-3">
            <p className="text-[14px] text-gray-600" aria-live="polite">
              <NumeroAnimado valor={visibles.length} className="font-semibold text-gray-900" />{' '}
              {visibles.length === 1 ? 'producto' : 'productos'}
              {totalPaginas > 1 && (
                <span className="tabular-nums">
                  {' '}
                  · página {pagina} de {totalPaginas}
                </span>
              )}
            </p>
            {hayCriterios && (
              <button
                type="button"
                onClick={quitarFiltros}
                className={`inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-[14px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
              >
                <X size={16} aria-hidden="true" />
                Quitar filtros
              </button>
            )}
          </div>
          <ListaAnimada como="ul" className={REJILLA} clave={String(pagina)}>
            {deLaPagina.map((producto, i) => (
              <ElementoAnimado key={producto.tarjeta.id} indice={i} layout>
                <TarjetaProducto
                  producto={producto.tarjeta}
                  favorito={favoritosCambiados[producto.tarjeta.id] ?? idsFavoritos.has(producto.tarjeta.id)}
                  onFavorito={(activo) => setFavoritosCambiados((previos) => ({ ...previos, [producto.tarjeta.id]: activo }))}
                />
              </ElementoAnimado>
            ))}
          </ListaAnimada>
          <Paginacion pagina={pagina} total={totalPaginas} onCambio={irAPagina} />
        </>
      )}
    </div>
  );

  return (
    <div className={`${CONTENEDOR} py-6 sm:py-8`}>
      <EncabezadoPagina titulo="Productos" detalle={detalle} />

      {escritorio ? (
        <div className="grid grid-cols-[248px_minmax(0,1fr)] items-start gap-8">
          <Aparecer como="aside" alMontar className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto overscroll-contain pb-4 pr-1">
            <h2 className="sr-only">Filtros</h2>
            {categorias.error && !categorias.datos && (
              <AvisoParcial className="mb-2" texto="No pudimos cargar las categorías." onReintentar={categorias.recargar} />
            )}
            {panelLateral}
          </Aparecer>
          <div className="min-w-0">
            <Aparecer alMontar className="mb-4 flex items-end gap-3">
              <div className="min-w-0 flex-1">
                <Buscador valor={busqueda} onCambio={setBusqueda} />
              </div>
              <SelectorOrden valor={orden} onCambio={cambiarOrden} />
            </Aparecer>
            {avisos}
            {resultados}
          </div>
        </div>
      ) : (
        <>
          <div className="sticky top-20 z-20 -mx-4 mb-4 border-b border-black/5 bg-pier-arena px-4 pt-2 sm:-mx-6 sm:px-6">
            <div className="flex gap-2">
              <div className="min-w-0 flex-1">
                <Buscador valor={busqueda} onCambio={setBusqueda} />
              </div>
              <button
                type="button"
                onClick={() => setHojaAbierta(true)}
                aria-haspopup="dialog"
                aria-label={numFiltros > 0 ? `Filtros y orden, ${numFiltros} ${numFiltros === 1 ? 'filtro activo' : 'filtros activos'}` : 'Filtros y orden'}
                className={`relative inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-white px-3.5 text-[14px] font-semibold text-pier-verde-oscuro ring-1 ring-pier-verde/30 hover:bg-pier-verde/5 ${PRESIONABLE}`}
              >
                <SlidersHorizontal size={18} aria-hidden="true" />
                <span aria-hidden="true" className="max-[359px]:hidden">
                  Filtros y orden
                </span>
                <AnimatePresence initial={false}>
                  {numFiltros > 0 && (
                    <motion.span
                      key="contador"
                      aria-hidden="true"
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.6, opacity: 0 }}
                      transition={RESORTE.rebote}
                      className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-pier-verde px-1 text-[12px] text-white"
                    >
                      <NumeroAnimado valor={numFiltros} />
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
            </div>
            <div className="mt-1">
              {categorias.datos ? (
                <PestanasCategorias opciones={opcionesCategoria} valor={categoriaElegida} onCambio={cambiarCategoria} />
              ) : categorias.error ? (
                <AvisoParcial className="pb-2" texto="No pudimos cargar las categorías." onReintentar={categorias.recargar} />
              ) : (
                <div className="flex h-11 items-center gap-3" aria-hidden="true">
                  {['w-12', 'w-20', 'w-24', 'w-16', 'w-20'].map((ancho, i) => (
                    <Esqueleto key={i} className={`h-4 shrink-0 rounded ${ancho}`} />
                  ))}
                </div>
              )}
            </div>
          </div>
          {avisos}
          {resultados}

          <Dialogo
            abierto={hojaAbierta}
            onCerrar={() => setHojaAbierta(false)}
            titulo="Filtros y orden"
            variante="hoja"
            pie={
              <>
                <BotonMovimiento variante="secundario" onClick={() => cambiarFiltros(SIN_FILTROS)} disabled={numFiltros === 0}>
                  Quitar filtros
                </BotonMovimiento>
                <BotonMovimiento onClick={() => setHojaAbierta(false)}>
                  {visibles.length === 0 ? (
                    'Sin resultados'
                  ) : (
                    <>
                      Ver <NumeroAnimado valor={visibles.length} /> {visibles.length === 1 ? 'producto' : 'productos'}
                    </>
                  )}
                </BotonMovimiento>
              </>
            }
          >
            <PanelFiltros
              variante="hoja"
              opciones={opcionesFiltro.datos}
              errorOpciones={opcionesFiltro.error}
              onReintentarOpciones={opcionesFiltro.recargar}
              filtros={filtros}
              onFiltros={cambiarFiltros}
              limites={limites}
              orden={{ valor: orden, onCambio: cambiarOrden }}
            />
          </Dialogo>
        </>
      )}
    </div>
  );
}

/** Buscador del catálogo: sin acentos ni mayúsculas («limon» encuentra «Limón») */
function Buscador({ valor, onCambio }: { valor: string; onCambio: (valor: string) => void }) {
  const id = useId();
  const campo = useRef<HTMLInputElement>(null);
  // Junto a «Filtros y orden», en un teléfono el ejemplo largo se cortaría a media frase
  const amplio = useAnchoMinimo(520);

  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        Buscar productos
      </label>
      <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
      <input
        ref={campo}
        id={id}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
        placeholder={amplio ? 'Buscar pastel, café, sabor…' : 'Buscar…'}
        className={`${CAMPO} pl-10 ${vozDisponible ? 'pr-20' : 'pr-11'} [&::-webkit-search-cancel-button]:hidden`}
      />
      {/* Búsqueda por voz (micrófono): lo dicho se escribe en el buscador */}
      <BotonBusquedaVoz onTexto={onCambio} className="absolute right-1 top-1" />
      <AnimatePresence initial={false}>
        {valor && (
          <motion.button
            key="borrar"
            type="button"
            aria-label="Borrar búsqueda"
            onClick={() => {
              onCambio('');
              campo.current?.focus();
            }}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={RESORTE.rebote}
            className={`absolute ${vozDisponible ? 'right-10' : 'right-0'} top-0 flex h-11 w-11 items-center justify-center rounded-xl text-gray-500 hover:text-gray-900`}
          >
            <X size={16} aria-hidden="true" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

function SelectorOrden({ valor, onCambio }: { valor: Orden; onCambio: (orden: Orden) => void }) {
  const id = useId();
  return (
    <div className="w-56 shrink-0">
      <label htmlFor={id} className={ETIQUETA_CAMPO}>
        Ordenar por
      </label>
      <select id={id} className={CAMPO} value={valor} onChange={(e) => onCambio(leerOrden(e.target.value))}>
        {ORDENES.map((opcion) => (
          <option key={opcion.valor} value={opcion.valor}>
            {opcion.texto}
          </option>
        ))}
      </select>
    </div>
  );
}
