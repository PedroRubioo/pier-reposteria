import { AlertCircle, Grid3X3, Heart, LayoutList, LogIn, RefreshCw, Search, ShoppingCart, SlidersHorizontal, Star, Tag, X, Zap } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import BotonBusquedaVoz from '../../components/BotonBusquedaVoz';
import { vozDisponible } from '../../hooks/useBusquedaPorVoz';
import { registrarBusqueda, registrarClicAgotado } from '../../utils/demandaNoAtendida';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

/** Lo más que la rejilla espera a las promociones antes de pintarse sin ellas (como ProductosCliente) */
const ESPERA_PROMOCIONES_MS = 1500;
const SIN_SERVIDOR = 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
const ERROR_GENERICO = 'El servidor no respondió como esperábamos. Inténtalo de nuevo.';

interface RespuestaApi {
  success?: boolean;
  message?: string;
}

/**
 * GET público. Devuelve el JSON si la respuesta es correcta; si no, lanza un
 * Error con el texto para la persona: sin conexión, el service worker
 * responde con un JSON propio cuyo `message` ya lo explica (Diseno_PWA.md §2.4)
 */
async function pedirJson<T extends RespuestaApi>(ruta: string, signal: AbortSignal): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, { signal });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error(SIN_SERVIDOR);
  }
  const datos: T = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok || datos.success !== true) throw new Error(datos.message || ERROR_GENERICO);
  return datos;
}

interface ProductoAPI {
  id: number;
  nombre: string;
  categoria: string;
  descripcion: string;
  precio_chico: string;
  precio_grande: string | null;
  imagen_url: string | null;
  rating: string;
  reviews: string;
  sabor: string | null;
  tamano: string | null;
  tipo: string | null;
  popular: boolean;
  stock_online: number;
}

interface CategoriaAPI {
  id: number;
  nombre: string;
}

interface PromocionActiva {
  id: number;
  tipo: string;
  producto_id: number | null;
  descuento_porcentaje: number | null;
  precio_oferta: number | null;
  fecha_fin: string | null;
  badge_destacado: string | null;
  codigo_descuento: string | null;
}

interface RespuestaProductos extends RespuestaApi {
  productos?: ProductoAPI[];
}

interface RespuestaCategorias extends RespuestaApi {
  categorias?: CategoriaAPI[];
}

interface RespuestaFiltros extends RespuestaApi {
  filtros?: { sabores: string[]; tamanos: string[]; tipos: string[] };
}

interface RespuestaPromociones extends RespuestaApi {
  promociones?: PromocionActiva[];
}

interface Producto {
  id: number;
  nombre: string;
  categoria: string;
  descripcion: string;
  precio: number;
  precioGrande?: number;
  imagen: string;
  rating: number;
  reviews: number;
  sabor?: string;
  tamano?: string;
  tipo?: string;
  popular?: boolean;
  agotado: boolean;
}

const RANGOS_PRECIO = [
  { label: 'Todos', min: 0, max: 99999 },
  { label: '$0 - $100', min: 0, max: 100 },
  { label: '$100 - $250', min: 100, max: 250 },
  { label: '$250 - $400', min: 250, max: 400 },
  { label: '$400 - $1000', min: 400, max: 1000 },
  { label: '$1000+', min: 1000, max: 99999 },
];

const PRECIO_MIN = 0;
const PRECIO_MAX = 99999;

const Productos: React.FC = () => {
  const navigate = useNavigate();
  const [busqueda, setBusqueda] = useState('');
  const [categoriaActiva, setCategoriaActiva] = useState('Todos');
  const [mostrarFiltros, setMostrarFiltros] = useState(false);
  const [vistaGrid, setVistaGrid] = useState(true);
  
  const [mostrarModalLogin, setMostrarModalLogin] = useState(false);
  const [accionPendiente, setAccionPendiente] = useState('');
  const [avisoAgotado, setAvisoAgotado] = useState<number | null>(null);

  const [filtroSabor, setFiltroSabor] = useState('Todos');
  const [filtroTamano, setFiltroTamano] = useState('Todos');
  const [filtroTipo, setFiltroTipo] = useState('Todos');
  const [rangoPrecios, setRangoPrecios] = useState<[number, number]>([PRECIO_MIN, PRECIO_MAX]);
  const [ordenarPor, setOrdenarPor] = useState('popular');
  const [paginaActual, setPaginaActual] = useState(1);
  const PRODUCTOS_POR_PAGINA = 12;

  // ── DATOS DESDE LA BD ──
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<string[]>(['Todos']);
  const [sabores, setSabores] = useState<string[]>(['Todos']);
  const [tamanos, setTamanos] = useState<string[]>(['Todos']);
  const [tipos, setTipos] = useState<string[]>(['Todos']);
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando');
  const [mensajeError, setMensajeError] = useState('');
  const [intento, setIntento] = useState(0);
  const [promociones, setPromociones] = useState<PromocionActiva[]>([]);

  // ── Cargar productos desde API ──
  // La rejilla espera productos, categorías y filtros, y a las promociones
  // como mucho 1.5 s: sin copia guardada de las promociones, el service
  // worker espera a la red y la rejilla se quedaría cargando. Si llegan
  // después, solo cambian el precio y la insignia (el orden queda fijo).
  // Si fallan los productos, estado de error con «Reintentar» en vez de un
  // falso «No encontramos productos».
  useEffect(() => {
    const control = new AbortController();
    const { signal } = control;
    setEstado('cargando');

    let temporizador = 0;
    const promocionesListas = pedirJson<RespuestaPromociones>('/api/promociones/activas', signal)
      .then((datos) => {
        if (!signal.aborted && Array.isArray(datos.promociones)) setPromociones(datos.promociones);
      })
      // Sin promociones, la rejilla muestra los precios normales
      .catch(() => undefined);
    const esperaPromociones = Promise.race([
      promocionesListas,
      new Promise<void>((resolver) => { temporizador = window.setTimeout(resolver, ESPERA_PROMOCIONES_MS); }),
    ]);

    const catalogo = Promise.all([
      pedirJson<RespuestaProductos>('/api/productos', signal),
      // Sin categorías o filtros la rejilla se sigue viendo: solo queda «Todos»
      pedirJson<RespuestaCategorias>('/api/categorias', signal).catch(() => null),
      pedirJson<RespuestaFiltros>('/api/filtros', signal).catch(() => null),
    ]);

    Promise.all([catalogo, esperaPromociones])
      .then(([[prodData, catData, filtrosData]]) => {
        if (signal.aborted) return;
        // Mapear campos de BD a interfaz del frontend
        setProductos((prodData.productos ?? []).map((p) => ({
          id: p.id,
          nombre: p.nombre,
          categoria: p.categoria,
          descripcion: p.descripcion || '',
          precio: parseFloat(p.precio_chico),
          precioGrande: p.precio_grande ? parseFloat(p.precio_grande) : undefined,
          imagen: p.imagen_url || 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400',
          rating: Math.round(parseFloat(p.rating) || 0),
          reviews: parseInt(p.reviews) || 0,
          sabor: p.sabor ?? undefined,
          tamano: p.tamano ?? undefined,
          tipo: p.tipo ?? undefined,
          popular: p.popular,
          agotado: Number(p.stock_online) === 0
        })));

        if (catData?.categorias) {
          setCategorias(['Todos', ...catData.categorias.map((c) => c.nombre)]);
        }

        if (filtrosData?.filtros) {
          setSabores(filtrosData.filtros.sabores);
          setTamanos(filtrosData.filtros.tamanos);
          setTipos(filtrosData.filtros.tipos);
        }
        setEstado('listo');
      })
      .catch((error: unknown) => {
        if (signal.aborted) return;
        console.error('Error cargando productos:', error);
        setMensajeError(error instanceof Error ? error.message : ERROR_GENERICO);
        setEstado('error');
      });

    return () => {
      control.abort();
      window.clearTimeout(temporizador);
    };
  }, [intento]);

  const mostrarRequiereLogin = useCallback((accion: string) => {
    setAccionPendiente(accion);
    setMostrarModalLogin(true);
  }, []);

  const cerrarModalLogin = useCallback(() => {
    setMostrarModalLogin(false);
    setAccionPendiente('');
  }, []);

  const irALogin = useCallback(() => {
    cerrarModalLogin();
    navigate('/login', { state: { from: '/productos', mensaje: `Inicia sesión para ${accionPendiente}` } });
  }, [navigate, accionPendiente, cerrarModalLogin]);

  const limpiarFiltros = useCallback(() => {
    setFiltroSabor('Todos');
    setFiltroTamano('Todos');
    setFiltroTipo('Todos');
    setRangoPrecios([PRECIO_MIN, PRECIO_MAX]);
    setOrdenarPor('popular');
  }, []);

  // El interés en un producto agotado queda registrado para el negocio
  const avisarme = useCallback((productoId: number) => {
    registrarClicAgotado(productoId);
    setAvisoAgotado(productoId);
    setTimeout(() => setAvisoAgotado(null), 2500);
  }, []);

  const getPromocion = (productoId: number) => promociones.find(p => p.producto_id === productoId);
  const calcularPrecioPromo = (precio: number, promo: PromocionActiva) => {
    if (promo.descuento_porcentaje) return Math.round(precio * (1 - promo.descuento_porcentaje / 100));
    return precio;
  };

  const filtrosActivos = useMemo(() => {
    let count = 0;
    if (filtroSabor !== 'Todos') count++;
    if (filtroTamano !== 'Todos') count++;
    if (filtroTipo !== 'Todos') count++;
    if (rangoPrecios[0] !== PRECIO_MIN || rangoPrecios[1] !== PRECIO_MAX) count++;
    return count;
  }, [filtroSabor, filtroTamano, filtroTipo, rangoPrecios]);

  // El orden con que se pintó la rejilla se queda fijo: las promociones que
  // llegan tarde cambian precio e insignia sin reacomodar tarjetas. Se vuelve
  // a ordenar con una acción de la persona (búsqueda, categoría, filtros u orden)
  const criteriosOrden = JSON.stringify([intento, busqueda, categoriaActiva, filtroSabor, filtroTamano, filtroTipo, rangoPrecios, ordenarPor]);
  const [ordenFijo, setOrdenFijo] = useState<{ criterios: string; conPromocion: ReadonlySet<number> } | null>(null);
  if (estado === 'listo' && ordenFijo?.criterios !== criteriosOrden) {
    setOrdenFijo({
      criterios: criteriosOrden,
      conPromocion: new Set(promociones.flatMap((promo) => (promo.producto_id === null ? [] : [promo.producto_id]))),
    });
  }
  const conPromocion = ordenFijo?.conPromocion;

  const productosFiltrados = useMemo(() => {
    const filtered = productos.filter(producto => {
      const matchBusqueda = producto.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
                           producto.descripcion.toLowerCase().includes(busqueda.toLowerCase());
      const matchCategoria = categoriaActiva === 'Todos' || producto.categoria === categoriaActiva;
      const matchSabor = filtroSabor === 'Todos' || producto.sabor === filtroSabor;
      const matchTamano = filtroTamano === 'Todos' || producto.tamano === filtroTamano;
      const matchTipo = filtroTipo === 'Todos' || producto.tipo === filtroTipo;
      const matchPrecio = producto.precio >= rangoPrecios[0] && producto.precio <= rangoPrecios[1];
      return matchBusqueda && matchCategoria && matchSabor && matchTamano && matchTipo && matchPrecio;
    });

    switch (ordenarPor) {
      case 'precio-asc': filtered.sort((a, b) => a.precio - b.precio); break;
      case 'precio-desc': filtered.sort((a, b) => b.precio - a.precio); break;
      case 'nombre': filtered.sort((a, b) => a.nombre.localeCompare(b.nombre)); break;
      case 'rating': filtered.sort((a, b) => b.reviews - a.reviews); break;
      case 'popular':
      default: filtered.sort((a, b) => {
        const aPromo = conPromocion?.has(a.id) ? 1 : 0;
        const bPromo = conPromocion?.has(b.id) ? 1 : 0;
        if (bPromo !== aPromo) return bPromo - aPromo;
        if ((b.popular ? 1 : 0) !== (a.popular ? 1 : 0)) return (b.popular ? 1 : 0) - (a.popular ? 1 : 0);
        return 0;
      }); break;
    }
    // Lo agotado siempre al final: se sigue viendo, pero sin estorbar
    filtered.sort((a, b) => Number(a.agotado) - Number(b.agotado));
    return filtered;
  }, [productos, busqueda, categoriaActiva, filtroSabor, filtroTamano, filtroTipo, rangoPrecios, ordenarPor, conPromocion]);

  // Resetear página al cambiar filtros
  useEffect(() => { setPaginaActual(1); }, [busqueda, categoriaActiva, filtroSabor, filtroTamano, filtroTipo, rangoPrecios, ordenarPor]);

  // Lo que la gente busca se registra (con cuántos resultados obtuvo):
  // las búsquedas sin resultado son las que más le dicen al negocio
  useEffect(() => {
    const termino = busqueda.trim();
    if (termino.length < 2) return;
    const t = setTimeout(() => registrarBusqueda(termino, productosFiltrados.length), 1200);
    return () => clearTimeout(t);
  }, [busqueda, productosFiltrados.length]);

  const totalPaginas = Math.ceil(productosFiltrados.length / PRODUCTOS_POR_PAGINA);
  const productosPaginados = useMemo(() => {
    const inicio = (paginaActual - 1) * PRODUCTOS_POR_PAGINA;
    return productosFiltrados.slice(inicio, inicio + PRODUCTOS_POR_PAGINA);
  }, [productosFiltrados, paginaActual]);

  const getSliderBackground = () => {
    const minPercent = ((rangoPrecios[0] - PRECIO_MIN) / (PRECIO_MAX - PRECIO_MIN)) * 100;
    const maxPercent = ((rangoPrecios[1] - PRECIO_MIN) / (PRECIO_MAX - PRECIO_MIN)) * 100;
    return `linear-gradient(to right, #e5e7eb ${minPercent}%, #6b7c3e ${minPercent}%, #6b7c3e ${maxPercent}%, #e5e7eb ${maxPercent}%)`;
  };

  // React 19 lleva el <title> al <head> mientras la página está montada
  const titulo = <title>Productos · Pier Repostería</title>;

  const encabezado = (
    <section className="bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-6 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl md:text-4xl font-heading font-bold mb-2">
          Nuestros Productos
        </h1>
        <p className="text-pier-arena text-base max-w-2xl">
          Explora nuestra selección de pasteles, postres y bebidas artesanales.
        </p>
      </div>
    </section>
  );

  // ── LOADING STATE ──
  if (estado === 'cargando') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24 flex items-center justify-center">
        {titulo}
        <div className="text-center">
          <RefreshCw size={32} className="animate-spin text-pier-verde mx-auto mb-3" />
          <p className="text-gray-500 text-sm">Cargando productos...</p>
        </div>
      </div>
    );
  }

  // ── ERROR: nunca un falso «No encontramos productos» ──
  if (estado === 'error') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
        {titulo}
        {encabezado}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div role="alert" className="max-w-lg mx-auto bg-white rounded-2xl shadow-md p-8 text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-red-50 rounded-full flex items-center justify-center">
              <AlertCircle size={32} className="text-red-500" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-gray-800 mb-2">No pudimos cargar el catálogo</h2>
            <p className="text-gray-600 text-sm mb-6">{mensajeError}</p>
            <button
              type="button"
              onClick={() => setIntento((n) => n + 1)}
              className="inline-flex items-center gap-2 bg-pier-verde text-white px-6 py-2.5 rounded-full text-sm font-bold hover:bg-pier-verde-oscuro transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-pier-verde focus-visible:ring-offset-2"
            >
              <RefreshCw size={16} aria-hidden="true" /> Reintentar
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      {titulo}
      {/* Hero compacto */}
      {encabezado}

      {/* Barra de búsqueda y filtros */}
      <section className="sticky top-20 z-30 bg-white/95 backdrop-blur-md shadow-md py-3 -mt-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Buscar productos..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className={`w-full pl-10 ${vozDisponible ? 'pr-20' : 'pr-4'} py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde transition-all`}
              />
              {busqueda && (
                <button onClick={() => setBusqueda('')} aria-label="Borrar búsqueda" className={`absolute ${vozDisponible ? 'right-12' : 'right-3'} top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600`}>
                  <X size={16} />
                </button>
              )}
              {/* Búsqueda por voz (micrófono): lo dicho se escribe en el buscador */}
              <BotonBusquedaVoz onTexto={setBusqueda} className="absolute right-1 top-1/2 -translate-y-1/2" />
            </div>

            <select
              value={ordenarPor}
              onChange={(e) => setOrdenarPor(e.target.value)}
              className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-pier-verde cursor-pointer"
            >
              <option value="popular">Más populares</option>
              <option value="precio-asc">Precio: menor a mayor</option>
              <option value="precio-desc">Precio: mayor a menor</option>
              <option value="nombre">Nombre A-Z</option>
              <option value="rating">Mejor valorados</option>
            </select>

            <button
              onClick={() => setMostrarFiltros(!mostrarFiltros)}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                mostrarFiltros || filtrosActivos > 0 ? 'bg-pier-verde text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <SlidersHorizontal size={18} />
              <span className="hidden sm:inline">Filtros</span>
              {filtrosActivos > 0 && (
                <span className="bg-white text-pier-verde text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">{filtrosActivos}</span>
              )}
            </button>

            <div className="hidden md:flex items-center gap-1 bg-gray-100 rounded-xl p-1">
              <button onClick={() => setVistaGrid(true)} className={`p-2 rounded-lg transition-colors ${vistaGrid ? 'bg-white shadow-sm text-pier-verde' : 'text-gray-500'}`}>
                <Grid3X3 size={18} />
              </button>
              <button onClick={() => setVistaGrid(false)} className={`p-2 rounded-lg transition-colors ${!vistaGrid ? 'bg-white shadow-sm text-pier-verde' : 'text-gray-500'}`}>
                <LayoutList size={18} />
              </button>
            </div>
          </div>

          {/* Categorías */}
          <div className="flex gap-2 mt-3 overflow-x-auto pb-1 scrollbar-hide">
            {categorias.map(categoria => (
              <button
                key={categoria}
                onClick={() => setCategoriaActiva(categoria)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                  categoriaActiva === categoria ? 'bg-pier-dorado text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {categoria}
              </button>
            ))}
          </div>

          {/* Panel de filtros avanzados */}
          <div className={`overflow-hidden transition-all duration-300 ${mostrarFiltros ? 'max-h-80 mt-3' : 'max-h-0'}`}>
            <div className="bg-gray-50 rounded-xl p-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Sabor</label>
                  <select value={filtroSabor} onChange={(e) => setFiltroSabor(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-pier-verde">
                    {sabores.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Tamaño</label>
                  <select value={filtroTamano} onChange={(e) => setFiltroTamano(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-pier-verde">
                    {tamanos.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Tipo</label>
                  <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-pier-verde">
                    {tipos.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                    Precio: <span className="text-pier-verde">${rangoPrecios[0]} - ${rangoPrecios[1] >= 500 ? '500+' : rangoPrecios[1]}</span>
                  </label>
                  <div className="relative pt-1">
                    <div className="h-2 rounded-full" style={{ background: getSliderBackground() }} />
                    <input type="range" min={PRECIO_MIN} max={PRECIO_MAX} value={rangoPrecios[0]}
                      onChange={(e) => { const v = Math.min(Number(e.target.value), rangoPrecios[1] - 10); setRangoPrecios([v, rangoPrecios[1]]); }}
                      className="absolute top-1 left-0 w-full h-2 appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-pier-verde [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:bg-pier-verde [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white" />
                    <input type="range" min={PRECIO_MIN} max={PRECIO_MAX} value={rangoPrecios[1]}
                      onChange={(e) => { const v = Math.max(Number(e.target.value), rangoPrecios[0] + 10); setRangoPrecios([rangoPrecios[0], v]); }}
                      className="absolute top-1 left-0 w-full h-2 appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-pier-verde [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:bg-pier-verde [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white" />
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {RANGOS_PRECIO.slice(1).map((rango) => (
                      <button key={rango.label} onClick={() => setRangoPrecios([rango.min, Math.min(rango.max, PRECIO_MAX)])}
                        className={`px-2 py-0.5 text-xs rounded-full transition-colors ${
                          rangoPrecios[0] === rango.min && (rangoPrecios[1] === rango.max || rangoPrecios[1] === PRECIO_MAX) ? 'bg-pier-verde text-white' : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                        }`}>{rango.label}</button>
                    ))}
                  </div>
                </div>
              </div>
              {filtrosActivos > 0 && (
                <button onClick={limpiarFiltros} className="mt-3 text-pier-verde hover:text-pier-verde-oscuro text-sm font-medium flex items-center gap-1">
                  <X size={14} /> Limpiar filtros ({filtrosActivos})
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Contador */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">
            <span className="font-bold text-pier-verde">{productosFiltrados.length}</span> productos encontrados — Página {paginaActual} de {totalPaginas || 1}
          </p>
          {filtrosActivos > 0 && (
            <div className="hidden md:flex items-center gap-2">
              {filtroSabor !== 'Todos' && (
                <span className="inline-flex items-center gap-1 px-2 py-1 bg-pier-verde/10 text-pier-verde text-xs rounded-full">
                  {filtroSabor} <button onClick={() => setFiltroSabor('Todos')}><X size={12} /></button>
                </span>
              )}
              {filtroTamano !== 'Todos' && (
                <span className="inline-flex items-center gap-1 px-2 py-1 bg-pier-verde/10 text-pier-verde text-xs rounded-full">
                  {filtroTamano} <button onClick={() => setFiltroTamano('Todos')}><X size={12} /></button>
                </span>
              )}
              {filtroTipo !== 'Todos' && (
                <span className="inline-flex items-center gap-1 px-2 py-1 bg-pier-verde/10 text-pier-verde text-xs rounded-full">
                  {filtroTipo} <button onClick={() => setFiltroTipo('Todos')}><X size={12} /></button>
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Grid de productos */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {productosFiltrados.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <Search size={40} className="text-gray-400" />
            </div>
            <h3 className="text-xl font-bold text-gray-700 mb-2">No encontramos productos</h3>
            <p className="text-gray-500 mb-6 text-sm">Intenta con otros filtros o términos de búsqueda</p>
            <button onClick={() => { setBusqueda(''); setCategoriaActiva('Todos'); limpiarFiltros(); }}
              className="bg-pier-verde text-white px-6 py-2.5 rounded-full text-sm font-bold hover:bg-pier-verde-oscuro transition-colors">
              Ver todos los productos
            </button>
          </div>
        ) : vistaGrid ? (
          <div data-section="productos" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 lista-escalonada">
            {productosPaginados.map((producto, index) => (
              <div key={producto.id}
                className="group bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
                style={{ transitionDelay: `${Math.min(index * 30, 300)}ms` }}>
                <div className="relative aspect-square overflow-hidden">
                  <img src={producto.imagen} alt={producto.nombre}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400'; }} />
                  {producto.popular && (
                    <div className="absolute top-2 left-2 z-20 bg-pier-dorado text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Star size={10} className="fill-white" /> Popular
                    </div>
                  )}
                  {(() => {
                    const promo = getPromocion(producto.id);
                    if (!promo) return null;
                    return (
                      <div className={`absolute ${producto.popular ? 'top-8' : 'top-2'} left-2 z-20 flex flex-col gap-1`}>
                        {promo.descuento_porcentaje && (
                          <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Tag size={10} /> -{promo.descuento_porcentaje}%
                          </span>
                        )}
                        {promo.tipo === 'temporada' && (
                          <span className="bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">De Temporada</span>
                        )}
                        {promo.tipo === 'relampago' && (
                          <span className="bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Zap size={10} /> Flash
                          </span>
                        )}
                        {promo.tipo === 'nuevo' && (
                          <span className="bg-blue-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">Nuevo</span>
                        )}
                        {promo.tipo === 'destacado' && promo.badge_destacado && (
                          <span className="bg-purple-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{promo.badge_destacado}</span>
                        )}
                      </div>
                    );
                  })()}
                  <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); mostrarRequiereLogin('agregar a favoritos'); }}
                    className="absolute top-2 right-2 z-20 w-8 h-8 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow hover:scale-110 transition-all cursor-pointer">
                    <Heart size={16} className="text-gray-400 hover:text-red-400" />
                  </button>
                  {producto.agotado && (
                    <div className="absolute inset-0 z-20 bg-white/55 flex items-start justify-center pt-4 pointer-events-none">
                      <span className="bg-gray-800/85 text-white text-[11px] font-bold px-3 py-1 rounded-full">Agotado</span>
                    </div>
                  )}
                  <div className="absolute inset-0 z-10 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                    <Link to={`/producto/${producto.id}`}
                      className="bg-white text-pier-verde-oscuro px-4 py-2 rounded-full text-sm font-bold hover:bg-pier-verde hover:text-white transition-colors pointer-events-auto">
                      Ver Detalles
                    </Link>
                  </div>
                </div>
                <div className="p-3">
                  <div className="flex items-center gap-1 mb-1">
                    <span className="text-[10px] font-medium text-pier-verde bg-pier-verde/10 px-1.5 py-0.5 rounded">{producto.categoria}</span>
                  </div>
                  <h3 className="font-bold text-gray-800 text-sm leading-tight line-clamp-1 group-hover:text-pier-verde transition-colors">{producto.nombre}</h3>
                  <p className="text-gray-500 text-xs mt-0.5 line-clamp-1">{producto.descripcion}</p>
                  <div className="flex items-center gap-0.5 mt-1.5">
                    {[...Array(Math.min(producto.rating, 5))].map((_, i) => (
                      <Star key={i} size={10} className="fill-yellow-400 text-yellow-400" />
                    ))}
                    <span className="text-[10px] text-gray-400 ml-1">({producto.reviews})</span>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div>
                      {(() => {
                        const promo = getPromocion(producto.id);
                        if (promo && (promo.descuento_porcentaje || promo.precio_oferta)) {
                          const precioFinal = calcularPrecioPromo(producto.precio, promo);
                          return (
                            <>
                              <p className="text-lg font-bold text-red-500">${precioFinal}</p>
                              <p className="text-xs text-gray-400 line-through">${producto.precio}</p>
                            </>
                          );
                        }
                        return <p className="text-lg font-bold text-pier-verde">${producto.precio}</p>;
                      })()}
                      {producto.precioGrande && <p className="text-[10px] text-gray-400">Grande: ${producto.precioGrande}</p>}
                    </div>
                    {producto.agotado ? (
                      <button onClick={(e) => { e.preventDefault(); avisarme(producto.id); }}
                        className="text-[10px] font-bold text-gray-600 bg-gray-100 hover:bg-pier-dorado hover:text-white px-2.5 py-1.5 rounded-full transition-colors">
                        {avisoAgotado === producto.id ? '¡Anotado!' : 'Avísame'}
                      </button>
                    ) : (
                      <button className="w-8 h-8 bg-pier-verde rounded-full flex items-center justify-center text-white hover:bg-pier-verde-oscuro hover:scale-110 transition-all"
                        onClick={(e) => { e.preventDefault(); mostrarRequiereLogin('agregar al carrito'); }}>
                        <ShoppingCart size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div data-section="productos" className="space-y-3 lista-escalonada">
            {productosPaginados.map((producto, index) => (
              <div key={producto.id}
                className="group bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-all duration-300"
                style={{ transitionDelay: `${Math.min(index * 30, 300)}ms` }}>
                <div className="flex">
                  <Link to={`/producto/${producto.id}`} className="relative w-28 h-28 md:w-36 md:h-36 flex-shrink-0">
                    <img src={producto.imagen} alt={producto.nombre} className="w-full h-full object-cover"
                      onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400'; }} />
                    {producto.popular && (
                      <div className="absolute top-2 left-2 bg-pier-dorado text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Star size={10} className="fill-white" /> Popular
                      </div>
                    )}
                    {(() => {
                      const promo = getPromocion(producto.id);
                      if (!promo) return null;
                      return (
                        <div className={`absolute ${producto.popular ? 'top-8' : 'top-2'} left-2 flex flex-col gap-1`}>
                          {promo.descuento_porcentaje && (
                            <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Tag size={10} /> -{promo.descuento_porcentaje}%
                            </span>
                          )}
                          {promo.tipo === 'temporada' && (
                            <span className="bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">De Temporada</span>
                          )}
                          {promo.tipo === 'relampago' && (
                            <span className="bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Zap size={10} /> Flash
                            </span>
                          )}
                          {promo.tipo === 'nuevo' && (
                            <span className="bg-blue-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">Nuevo</span>
                          )}
                          {promo.tipo === 'destacado' && promo.badge_destacado && (
                            <span className="bg-purple-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{promo.badge_destacado}</span>
                          )}
                        </div>
                      );
                    })()}
                  </Link>
                  <div className="flex-1 p-3 md:p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium text-pier-verde bg-pier-verde/10 px-2 py-0.5 rounded">{producto.categoria}</span>
                        <div className="flex items-center gap-0.5">
                          {[...Array(Math.min(producto.rating, 5))].map((_, i) => (
                            <Star key={i} size={10} className="fill-yellow-400 text-yellow-400" />
                          ))}
                          <span className="text-xs text-gray-400 ml-1">({producto.reviews})</span>
                        </div>
                      </div>
                      <Link to={`/producto/${producto.id}`}>
                        <h3 className="font-bold text-gray-800 group-hover:text-pier-verde transition-colors">{producto.nombre}</h3>
                      </Link>
                      <p className="text-gray-500 text-sm mt-0.5 line-clamp-1">{producto.descripcion}</p>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-3">
                        {(() => {
                          const promo = getPromocion(producto.id);
                          if (promo && (promo.descuento_porcentaje || promo.precio_oferta)) {
                            const precioFinal = calcularPrecioPromo(producto.precio, promo);
                            return (
                              <>
                                <p className="text-xl font-bold text-red-500">${precioFinal}</p>
                                <p className="text-sm text-gray-400 line-through">${producto.precio}</p>
                              </>
                            );
                          }
                          return <p className="text-xl font-bold text-pier-verde">${producto.precio}</p>;
                        })()}
                        {producto.precioGrande && <p className="text-xs text-gray-400">Grande: ${producto.precioGrande}</p>}
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => mostrarRequiereLogin('agregar a favoritos')}
                          className="w-9 h-9 border border-gray-200 rounded-full flex items-center justify-center hover:border-red-300 transition-colors">
                          <Heart size={16} className="text-gray-400" />
                        </button>
                        <button onClick={() => mostrarRequiereLogin('agregar al carrito')}
                          className="bg-pier-verde text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-pier-verde-oscuro transition-colors flex items-center gap-1">
                          <ShoppingCart size={14} /> <span className="hidden md:inline">Agregar</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Paginación */}
        {totalPaginas > 1 && (
          <div className="flex items-center justify-center gap-2 mt-10">
            <button onClick={() => { setPaginaActual(p => Math.max(1, p - 1)); window.scrollTo({ top: 300, behavior: 'smooth' }); }}
              disabled={paginaActual === 1}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium hover:bg-pier-verde hover:text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed">
              Anterior
            </button>
            {Array.from({ length: totalPaginas }, (_, i) => i + 1)
              .filter(p => p === 1 || p === totalPaginas || Math.abs(p - paginaActual) <= 1)
              .map((p, idx, arr) => (
                <React.Fragment key={p}>
                  {idx > 0 && arr[idx - 1] !== p - 1 && <span className="text-gray-400">...</span>}
                  <button onClick={() => { setPaginaActual(p); window.scrollTo({ top: 300, behavior: 'smooth' }); }}
                    className={`w-10 h-10 rounded-lg text-sm font-bold transition-all ${paginaActual === p ? 'bg-pier-verde text-white shadow-lg' : 'border border-gray-200 hover:bg-pier-verde/10'}`}>
                    {p}
                  </button>
                </React.Fragment>
              ))}
            <button onClick={() => { setPaginaActual(p => Math.min(totalPaginas, p + 1)); window.scrollTo({ top: 300, behavior: 'smooth' }); }}
              disabled={paginaActual === totalPaginas}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium hover:bg-pier-verde hover:text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed">
              Siguiente
            </button>
          </div>
        )}
      </section>

      {/* Modal de Login Requerido */}
      {mostrarModalLogin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={cerrarModalLogin}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fadeIn anim-velo" />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-scaleIn anim-pop" onClick={(e) => e.stopPropagation()}>
            <button onClick={cerrarModalLogin} className="absolute top-4 right-4 w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors">
              <X size={20} className="text-gray-500" />
            </button>
            <div className="text-center">
              <div className="w-16 h-16 bg-pier-verde/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <LogIn size={32} className="text-pier-verde" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Inicia sesión para continuar</h3>
              <p className="text-gray-500 mb-6">
                Para <span className="font-semibold text-pier-verde">{accionPendiente}</span> necesitas tener una cuenta.
                Inicia sesión o regístrate para disfrutar de todas las funciones.
              </p>
              <div className="space-y-3">
                <button onClick={irALogin} className="w-full bg-pier-verde text-white py-3 rounded-xl font-bold hover:bg-pier-verde-oscuro transition-colors flex items-center justify-center gap-2">
                  <LogIn size={20} /> Iniciar Sesión
                </button>
                <Link to="/registro" onClick={cerrarModalLogin}
                  className="block w-full border-2 border-pier-verde text-pier-verde py-3 rounded-xl font-bold hover:bg-pier-verde/5 transition-colors">
                  Crear Cuenta
                </Link>
                <button onClick={cerrarModalLogin} className="w-full text-gray-500 py-2 text-sm hover:text-gray-700 transition-colors">
                  Continuar explorando
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
        .animate-fadeIn { animation: fadeIn 0.2s ease-out forwards; }
        .animate-scaleIn { animation: scaleIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>
    </div>
  );
};

export default Productos;