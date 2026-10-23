import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ShoppingCart, Heart, Star, ChevronLeft, ChevronRight, Plus, Minus, Share2, ThumbsUp, X, LogIn, Check, Tag, Zap, AlertCircle, RefreshCw, WifiOff } from 'lucide-react';

import Recomendaciones from '../../components/compartido/Recomendaciones';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const FOTO_RESPALDO = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600';

/**
 * - cargando: la primera petición (el spinner nunca se queda girando: cada
 *   falla termina en otro estado)
 * - listo: el detalle completo
 * - sinCopia: sin conexión y sin copia del detalle; se pinta con la fila del
 *   catálogo guardado (sin reseñas ni relacionados) o, si tampoco está, se dice
 * - noEncontrado: el servidor respondió 404
 * - error: otra falla, con su mensaje y «Reintentar»
 */
type EstadoDetalle = 'cargando' | 'listo' | 'sinCopia' | 'noEncontrado' | 'error';

interface ProductoDetalle {
  id: number;
  nombre: string;
  categoria: string;
  descripcion: string;
  imagenes: string[];
  rating: number;
  reviews: number;
  precios: { chico?: number; grande?: number; unico?: number };
  porciones: { chico?: string; grande?: string; unico?: string };
  ingredientes: string[];
  tiempoPreparacion: string;
  popular: boolean;
  sabor: string | null;
  tipo: string | null;
}

interface ResenaDisplay {
  nombre: string;
  fecha: string;
  rating: number;
  titulo: string;
  comentario: string;
  verificada: boolean;
  util: number;
  respuesta_negocio?: string;
}

interface RelacionadoDisplay {
  id: number;
  nombre: string;
  imagenes: string[];
  precios: { chico?: number; grande?: number; unico?: number };
}

interface ResenaAPIRaw {
  id: number;
  usuario_id: number;
  rating: number;
  titulo: string;
  comentario: string;
  verificada: boolean;
  util_count: number;
  created_at: string;
  autor_nombre: string;
  autor_apellido: string;
  respuesta_negocio?: string | null;
}

interface RelacionadoAPIRaw {
  id: number;
  nombre: string;
  imagen_url: string | null;
  precio_chico: string;
  precio_grande: string | null;
}

/** Campos comunes de GET /api/productos/:id y de cada fila de GET /api/productos */
interface ProductoAPIRaw {
  id: number;
  nombre: string;
  categoria: string;
  descripcion: string | null;
  precio_chico: string;
  precio_grande: string | null;
  imagen_url: string | null;
  imagenes: ReadonlyArray<{ url?: string } | string> | null;
  ingredientes: string[] | null;
  popular: boolean;
  sabor: string | null;
  tipo: string | null;
  reviews: number | string;
}

interface RespuestaDetalle {
  success?: boolean;
  message?: string;
  codigo?: string;
  producto?: ProductoAPIRaw & { rating_promedio: string };
  resenas?: ResenaAPIRaw[];
  relacionados?: RelacionadoAPIRaw[];
}

interface RespuestaCatalogo {
  success?: boolean;
  productos?: Array<ProductoAPIRaw & { rating: string }>;
}

interface PromocionProducto {
  producto_id: number | null;
  tipo: string;
  descuento_porcentaje: number | null;
  precio_oferta: number | null;
  badge_destacado: string | null;
  nombre_temporada: string | null;
}

/** El mismo armado para el detalle y para la fila del catálogo (calificación aparte: cada uno la nombra distinto) */
function armarProducto(p: ProductoAPIRaw, calificacion: string): ProductoDetalle {
  const galeriaImgs = (p.imagenes ?? [])
    .map((img) => (typeof img === 'string' ? img : img.url ?? ''))
    .filter((url) => url !== '');
  const principal = p.imagen_url || FOTO_RESPALDO;
  return {
    id: p.id, nombre: p.nombre, categoria: p.categoria, descripcion: p.descripcion || '',
    imagenes: [principal, ...galeriaImgs.filter(url => url !== principal)],
    rating: Math.round(parseFloat(calificacion) || 0), reviews: Number(p.reviews) || 0,
    precios: p.precio_grande ? { chico: parseFloat(p.precio_chico), grande: parseFloat(p.precio_grande) } : { unico: parseFloat(p.precio_chico) },
    porciones: p.precio_grande ? { chico: '12 porciones aprox.', grande: '20-25 porciones aprox.' } : { unico: '1 porción' },
    ingredientes: p.ingredientes || [], tiempoPreparacion: '24-48 horas', popular: p.popular,
    sabor: p.sabor || null, tipo: p.tipo || null
  };
}

const DetalleProductoPublico = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Scroll arriba al cambiar de producto
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [id]);

  const [producto, setProducto] = useState<ProductoDetalle | null>(null);
  const [estado, setEstado] = useState<EstadoDetalle>('cargando');
  const [mensajeError, setMensajeError] = useState('');
  const [intento, setIntento] = useState(0);
  const [tamanoSeleccionado, setTamanoSeleccionado] = useState<'chico' | 'grande' | 'unico'>('chico');
  const [cantidad, setCantidad] = useState(1);
  const [imagenActiva, setImagenActiva] = useState(0);
  const [imagenAnterior, setImagenAnterior] = useState<number | null>(null);
  const [direccionImg, setDireccionImg] = useState<'izq' | 'der'>('der');
  const [animandoImg, setAnimandoImg] = useState(false);
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());

  const [mostrarModalLogin, setMostrarModalLogin] = useState(false);
  const [accionPendiente, setAccionPendiente] = useState('');

  const [modalResenas, setModalResenas] = useState(false);
  const [modalCerrando, setModalCerrando] = useState(false);
  const [filtroModalEstrellas, setFiltroModalEstrellas] = useState(0);
  const [ordenModal, setOrdenModal] = useState<'recientes' | 'utiles'>('recientes');

  const [resenasProducto, setResenasProducto] = useState<ResenaDisplay[]>([]);
  const [productosRelacionados, setProductosRelacionados] = useState<RelacionadoDisplay[]>([]);
  const [promoProducto, setPromoProducto] = useState<PromocionProducto | null>(null);

  const cambiarImagen = (nueva: number, dir?: 'izq' | 'der') => {
    if (nueva === imagenActiva || animandoImg) return;
    setDireccionImg(dir ?? (nueva > imagenActiva ? 'der' : 'izq'));
    setImagenAnterior(imagenActiva);
    setImagenActiva(nueva);
    setAnimandoImg(true);
    setTimeout(() => { setImagenAnterior(null); setAnimandoImg(false); }, 500);
  };

  const mostrarRequiereLogin = (accion: string) => { setAccionPendiente(accion); setMostrarModalLogin(true); };
  const cerrarModalLogin = () => { setMostrarModalLogin(false); setAccionPendiente(''); };
  const irALogin = () => { cerrarModalLogin(); navigate('/login', { state: { from: `/producto/${id}`, mensaje: `Inicia sesión para ${accionPendiente}` } }); };

  const abrirModalResenas = () => { setModalResenas(true); setModalCerrando(false); document.body.style.overflow = 'hidden'; };
  const cerrarModalResenas = () => {
    if (modalCerrando) return;
    setModalCerrando(true);
    setTimeout(() => { setModalResenas(false); setModalCerrando(false); document.body.style.overflow = ''; }, 320);
  };

  useEffect(() => { return () => { document.body.style.overflow = ''; }; }, []);

  useEffect(() => {
    const control = new AbortController();
    const { signal } = control;

    const mostrar = (p: ProductoAPIRaw, calificacion: string) => {
      setProducto(armarProducto(p, calificacion));
      setImagenActiva(0); setCantidad(1);
      if (!p.precio_grande) setTamanoSeleccionado('unico'); else setTamanoSeleccionado('chico');
    };

    // Sin conexión y sin copia del detalle: la fila del catálogo guardado
    // trae casi todos los campos. Sin reseñas ni relacionados (no se inventan)
    const desdeCatalogo = async () => {
      let fila: (ProductoAPIRaw & { rating: string }) | undefined;
      try {
        const res = await fetch(`${API_URL}/api/productos`, { signal });
        const data: RespuestaCatalogo = await res.json().catch(() => ({}));
        if (res.ok && data.success && Array.isArray(data.productos)) {
          fila = data.productos.find((p) => p.id === Number(id));
        }
      } catch {
        // Tampoco hay catálogo guardado: abajo se dice que el producto no está en el dispositivo
      }
      if (signal.aborted) return;
      if (fila) mostrar(fila, fila.rating); else setProducto(null);
      setResenasProducto([]);
      setProductosRelacionados([]);
      setEstado('sinCopia');
    };

    const cargarProducto = async () => {
      try {
        const res = await fetch(`${API_URL}/api/productos/${id}`, { signal });
        const data: RespuestaDetalle = await res.json().catch(() => ({}));
        if (signal.aborted) return;

        if (res.ok && data.success && data.producto) {
          const p = data.producto;
          mostrar(p, p.rating_promedio);

          const resenas = data.resenas ?? [];
          setResenasProducto(resenas.map((r) => ({
            nombre: `${r.autor_nombre} ${r.autor_apellido?.charAt(0) || ''}.`,
            fecha: r.created_at, rating: r.rating, titulo: r.titulo || '',
            comentario: r.comentario, verificada: r.verificada, util: r.util_count || 0,
            respuesta_negocio: r.respuesta_negocio || undefined
          })));

          const relacionados = data.relacionados ?? [];
          setProductosRelacionados(relacionados.map((r) => ({
            id: r.id, nombre: r.nombre, imagenes: [r.imagen_url || FOTO_RESPALDO],
            precios: r.precio_grande ? { chico: parseFloat(r.precio_chico), grande: parseFloat(r.precio_grande) } : { unico: parseFloat(r.precio_chico) }
          })));
          setEstado('listo');
          return;
        }
        // Sin el producto anterior en pantalla: «Reintentar» muestra el spinner, no otro producto
        if (res.status === 404) {
          setProducto(null);
          setEstado('noEncontrado');
          return;
        }
        // El service worker responde así cuando no hay red ni copia guardada (Diseno_PWA.md §2.4)
        if (data.codigo === 'SIN_CONEXION_SIN_COPIA') {
          await desdeCatalogo();
          return;
        }
        setProducto(null);
        setMensajeError(data.message || 'No pudimos cargar este producto. Inténtalo de nuevo.');
        setEstado('error');
      } catch (error) {
        if (signal.aborted) return;
        // Falla de red sin service worker que responda (primera visita, navegador sin SW)
        console.error('Error cargando producto:', error);
        await desdeCatalogo();
      }
    };

    // Un id que no es número nunca existe: el servidor respondería 500
    if (!id || !/^\d+$/.test(id)) {
      setProducto(null);
      setEstado('noEncontrado');
      return;
    }
    setEstado('cargando');
    void cargarProducto();
    fetch(`${API_URL}/api/promociones/activas`, { signal })
      .then((r) => r.json())
      .then((d: { success?: boolean; promociones?: PromocionProducto[] }) => {
        if (signal.aborted) return;
        // Sin la lista (sin conexión y sin copia), sin promoción: nunca la de otro producto
        const promo = d.success && Array.isArray(d.promociones) ? d.promociones.find((p) => p.producto_id === Number(id)) : undefined;
        setPromoProducto(promo ?? null);
      })
      .catch(() => {
        if (!signal.aborted) setPromoProducto(null);
      });
    return () => control.abort();
  }, [id, intento]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { const s = entry.target.getAttribute('data-section'); if (s) setVisibleSections(prev => new Set([...prev, s])); }
      });
    }, { threshold: 0.1 });
    document.querySelectorAll('[data-section]').forEach(s => observer.observe(s));
    return () => observer.disconnect();
  }, [producto]);

  // Avisos de página completa: no encontrado, error y sin copia en el dispositivo
  const avisoPagina = (opciones: { titulo: string; icono: 'alerta' | 'sinConexion'; encabezado: string; texto: string; reintentar?: boolean }) => (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      <title>{`${opciones.titulo} · Pier Repostería`}</title>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div role="alert" className="max-w-lg mx-auto bg-white rounded-2xl shadow-md p-8 text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-pier-arena/60 rounded-full flex items-center justify-center">
            {opciones.icono === 'sinConexion'
              ? <WifiOff size={30} className="text-pier-verde-oscuro" aria-hidden="true" />
              : <AlertCircle size={30} className="text-red-500" aria-hidden="true" />}
          </div>
          <h1 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-2">{opciones.encabezado}</h1>
          <p className="text-gray-600 mb-6">{opciones.texto}</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {opciones.reintentar && (
              <button
                type="button"
                onClick={() => setIntento((n) => n + 1)}
                className="inline-flex items-center justify-center gap-2 bg-pier-verde text-white px-6 py-2.5 rounded-full font-semibold hover:bg-pier-verde-oscuro transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-pier-verde focus-visible:ring-offset-2"
              >
                <RefreshCw size={16} aria-hidden="true" /> Reintentar
              </button>
            )}
            <Link
              to="/productos"
              className={`inline-flex items-center justify-center px-6 py-2.5 rounded-full font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-pier-verde focus-visible:ring-offset-2 ${opciones.reintentar ? 'border-2 border-pier-verde text-pier-verde hover:bg-pier-verde/5' : 'bg-pier-verde text-white hover:bg-pier-verde-oscuro'}`}
            >
              Ver catálogo
            </Link>
          </div>
        </div>
      </section>
    </div>
  );

  if (estado === 'noEncontrado') {
    return avisoPagina({ titulo: 'Producto no encontrado', icono: 'alerta', encabezado: 'Producto no encontrado', texto: 'Este producto no existe o ya no está a la venta.' });
  }
  if (estado === 'error') {
    return avisoPagina({ titulo: 'Producto', icono: 'alerta', encabezado: 'No pudimos cargar el producto', texto: mensajeError, reintentar: true });
  }
  if (estado === 'sinCopia' && !producto) {
    return avisoPagina({ titulo: 'Producto', icono: 'sinConexion', encabezado: 'No disponible sin conexión', texto: 'Sin conexión. Este producto todavía no se ha guardado en este dispositivo.' });
  }
  if (!producto) {
    return (<div className="min-h-screen flex items-center justify-center bg-pier-arena/30"><title>Producto · Pier Repostería</title><div className="text-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pier-verde mx-auto mb-4"></div><p className="text-gray-600">Cargando producto...</p></div></div>);
  }
  // Con la fila del catálogo: sin reseñas ni relacionados, y se dice por qué
  const vistaDesdeCatalogo = estado === 'sinCopia';

  const precioActual = producto.precios[tamanoSeleccionado] ?? producto.precios.unico ?? 0;
  const porcionesActual = producto.porciones[tamanoSeleccionado] ?? producto.porciones.unico ?? '';
  const tieneTamanos = producto.precios.chico !== undefined && producto.precios.grande !== undefined;

  const calcularPrecioConDescuento = (precio: number) => {
    if (!promoProducto || !promoProducto.descuento_porcentaje) return precio;
    return Math.round(precio * (1 - promoProducto.descuento_porcentaje / 100));
  };

  const tieneDescuento = promoProducto && promoProducto.descuento_porcentaje;
  const precioConDescuento = calcularPrecioConDescuento(precioActual);

  const PromoBadge = () => {
    if (!promoProducto) return null;
    return (
      <div className="flex flex-wrap gap-2 mb-3">
        {promoProducto.descuento_porcentaje && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-500 text-white text-sm font-bold rounded-full"><Tag size={14} /> -{promoProducto.descuento_porcentaje}%</span>
        )}
        {promoProducto.tipo === 'relampago' && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-orange-500 text-white text-sm font-bold rounded-full"><Zap size={14} className="fill-white" /> Oferta Relámpago</span>
        )}
        {promoProducto.tipo === 'temporada' && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-orange-600 text-white text-sm font-bold rounded-full">{promoProducto.nombre_temporada || 'De Temporada'}</span>
        )}
        {promoProducto.tipo === 'nuevo' && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-500 text-white text-sm font-bold rounded-full">Nuevo</span>
        )}
        {promoProducto.tipo === 'destacado' && promoProducto.badge_destacado && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-500 text-white text-sm font-bold rounded-full">{promoProducto.badge_destacado}</span>
        )}
      </div>
    );
  };

  const distribucion = [5, 4, 3, 2, 1].map((stars) => {
    const count = resenasProducto.filter((r) => r.rating === stars).length;
    const pct = resenasProducto.length > 0 ? Math.round((count / resenasProducto.length) * 100) : 0;
    return { stars, count, pct };
  });

  const promedioReal = resenasProducto.length > 0
    ? (resenasProducto.reduce((acc, r) => acc + r.rating, 0) / resenasProducto.length).toFixed(1) : '0.0';

  const resenasModal = resenasProducto
    .filter((r) => filtroModalEstrellas === 0 || r.rating === filtroModalEstrellas)
    .sort((a, b) => { if (ordenModal === 'utiles') return b.util - a.util; return new Date(b.fecha).getTime() - new Date(a.fecha).getTime(); });

  const ResenaItem = ({ resena, compact = false }: { resena: ResenaDisplay; compact?: boolean }) => (
    <div className={`${compact ? 'py-5' : 'pb-6'} border-b border-gray-100 last:border-0`}>
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-3">
          <div className={`${compact ? 'w-9 h-9 text-sm' : 'w-10 h-10'} bg-gradient-to-br from-pier-dorado to-pier-dorado-oscuro rounded-full flex items-center justify-center text-white font-bold flex-shrink-0`}>{resena.nombre.charAt(0)}</div>
          <div>
            <p className="font-semibold text-pier-verde-oscuro text-sm">{resena.nombre}</p>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex gap-0.5">{[...Array(5)].map((_, i) => <Star key={i} size={12} className={i < resena.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} />)}</div>
              {resena.verificada && <span className="text-xs text-pier-verde flex items-center gap-0.5"><Check size={10} /> Compra verificada</span>}
            </div>
          </div>
        </div>
        <span className="text-xs text-gray-400 flex-shrink-0">{new Date(resena.fecha).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
      </div>
      <div className="ml-[48px]">
        {resena.titulo && <p className="font-semibold text-gray-800 mb-1 text-sm">{resena.titulo}</p>}
        <p className="text-gray-600 leading-relaxed text-sm">{resena.comentario}</p>
        {resena.respuesta_negocio && (
          <div className="mt-3 p-3 bg-pier-arena/50 rounded-xl border-l-3 border-pier-dorado">
            <p className="text-xs font-semibold text-pier-dorado-oscuro mb-1">Respuesta de Pier Repostería</p>
            <p className="text-sm text-gray-700">{resena.respuesta_negocio}</p>
          </div>
        )}
        <button className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-pier-verde mt-2 transition-colors"><ThumbsUp size={12} /> Útil ({resena.util})</button>
      </div>
    </div>
  );

  const ResumenCalificacion = ({ compacto = false }: { compacto?: boolean }) => (
    <div className={`flex flex-col sm:flex-row items-center gap-6 ${compacto ? '' : 'mb-8 pb-8 border-b border-gray-100'}`}>
      <div className="text-center">
        <p className={`${compacto ? 'text-4xl' : 'text-5xl'} font-bold text-pier-verde-oscuro`}>{promedioReal}</p>
        <div className="flex gap-0.5 mt-1 justify-center">{[...Array(5)].map((_, i) => <Star key={i} size={compacto ? 14 : 18} className={i < Math.round(Number(promedioReal)) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} />)}</div>
        <p className="text-xs text-gray-500 mt-1">{resenasProducto.length} calificaciones</p>
      </div>
      <div className="flex-1 space-y-1.5 w-full">
        {distribucion.map(({ stars, count, pct }) => (
          <div key={stars} className="flex items-center gap-2">
            <span className="text-xs text-gray-500 w-6 text-right">{stars}</span>
            <Star size={12} className="fill-yellow-400 text-yellow-400" />
            <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden"><div className="h-full bg-yellow-400 rounded-full transition-all duration-500" style={{ width: `${pct}%` }}></div></div>
            <span className="text-xs text-gray-400 w-6">{count}</span>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      <title>{`${producto.nombre} · Pier Repostería`}</title>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-pier-verde hover:text-pier-verde-oscuro transition-colors font-medium"><ChevronLeft size={20} /> Volver al catálogo</button>
        {vistaDesdeCatalogo && (
          // id de las reseñas: «(N reseñas)» y los enlaces …#resenas-producto llegan a este aviso
          <div id="resenas-producto" role="status" className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <WifiOff size={18} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
            <p>Sin conexión: mostramos los datos guardados del catálogo; las opiniones se verán al volver la conexión.</p>
          </div>
        )}
      </div>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div data-section="main" className={`grid lg:grid-cols-2 gap-12 transition-all duration-1000 ${visibleSections.has('main') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          {/* Galería */}
          <div className="flex gap-4">
            <div className="hidden sm:flex flex-col gap-2 flex-shrink-0">
              {producto.imagenes.map((img, idx) => (
                <button key={idx} onMouseEnter={() => cambiarImagen(idx)} onClick={() => cambiarImagen(idx)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition-all flex-shrink-0 ${imagenActiva === idx ? 'border-pier-verde shadow-md' : 'border-gray-200 hover:border-gray-300'}`}>
                  <img src={img} alt={`${producto.nombre} - ${idx + 1}`} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=100'; }} />
                </button>
              ))}
            </div>
            <div className="relative flex-1">
              <div className="aspect-square rounded-3xl overflow-hidden shadow-2xl bg-white relative">
                <style>{`
                  @keyframes imgEntraDer { 0% { opacity: 0; transform: translateX(6%) scale(0.98); } 100% { opacity: 1; transform: translateX(0) scale(1); } }
                  @keyframes imgSaleDer { 0% { opacity: 1; transform: translateX(0) scale(1); } 100% { opacity: 0; transform: translateX(-4%) scale(0.98); } }
                  @keyframes imgEntraIzq { 0% { opacity: 0; transform: translateX(-6%) scale(0.98); } 100% { opacity: 1; transform: translateX(0) scale(1); } }
                  @keyframes imgSaleIzq { 0% { opacity: 1; transform: translateX(0) scale(1); } 100% { opacity: 0; transform: translateX(4%) scale(0.98); } }
                `}</style>
                {imagenAnterior !== null && (
                  <img src={producto.imagenes[imagenAnterior]} alt="" className="absolute inset-0 w-full h-full object-cover"
                    style={{ animation: `${direccionImg === 'der' ? 'imgSaleDer' : 'imgSaleIzq'} 0.45s cubic-bezier(0.4, 0, 0.2, 1) forwards`, zIndex: 1 }}
                    onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600'; }} />
                )}
                <img key={imagenActiva} src={producto.imagenes[imagenActiva]} alt={producto.nombre} className="absolute inset-0 w-full h-full object-cover"
                  style={imagenAnterior !== null ? { animation: `${direccionImg === 'der' ? 'imgEntraDer' : 'imgEntraIzq'} 0.45s cubic-bezier(0.4, 0, 0.2, 1) forwards`, zIndex: 2 } : { zIndex: 2 }}
                  onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600'; }} />
                {producto.imagenes.length > 1 && (
                  <>
                    <button onClick={() => cambiarImagen(imagenActiva === 0 ? producto.imagenes.length - 1 : imagenActiva - 1, 'izq')} className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 hover:bg-white rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110" style={{ zIndex: 10 }}><ChevronLeft size={20} className="text-gray-700" /></button>
                    <button onClick={() => cambiarImagen(imagenActiva === producto.imagenes.length - 1 ? 0 : imagenActiva + 1, 'der')} className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 hover:bg-white rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110" style={{ zIndex: 10 }}><ChevronRight size={20} className="text-gray-700" /></button>
                  </>
                )}
                {producto.imagenes.length > 1 && <div className="absolute bottom-4 right-4 bg-black/50 text-white text-xs px-3 py-1.5 rounded-full backdrop-blur-sm" style={{ zIndex: 10 }}>{imagenActiva + 1} / {producto.imagenes.length}</div>}
              </div>
              {producto.imagenes.length > 1 && (
                <div className="flex sm:hidden justify-center gap-1.5 mt-4">
                  {producto.imagenes.map((_, idx) => <button key={idx} onClick={() => cambiarImagen(idx)} className={`rounded-full transition-all ${imagenActiva === idx ? 'w-6 h-2 bg-pier-verde' : 'w-2 h-2 bg-gray-300'}`} />)}
                </div>
              )}
              {producto.popular && <div className="absolute top-4 left-4 bg-pier-dorado text-white px-4 py-2 rounded-full font-bold shadow-lg flex items-center gap-1"><Star size={16} className="fill-white" /> Popular</div>}
              <button onClick={() => mostrarRequiereLogin('agregar a favoritos')} className="absolute top-4 right-4 w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:scale-110 transition-transform"><Heart size={24} className="text-gray-400" /></button>
            </div>
          </div>

          {/* Info */}
          <div className="flex flex-col">
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="inline-block px-4 py-1 bg-pier-verde/10 text-pier-verde text-sm font-semibold rounded-full">{producto.categoria}</span>
              {producto.tipo && <span className="inline-block px-3 py-1 bg-pier-dorado/10 text-pier-dorado-oscuro text-sm font-medium rounded-full">{producto.tipo}</span>}
              {producto.sabor && <span className="inline-block px-3 py-1 bg-purple-50 text-purple-700 text-sm font-medium rounded-full">{producto.sabor}</span>}
            </div>
            <h1 className="text-4xl font-heading font-bold text-pier-verde-oscuro mb-4">{producto.nombre}</h1>
            <div className="flex items-center gap-2 mb-6">
              <div className="flex">{[...Array(5)].map((_, i) => <Star key={i} size={20} className={i < producto.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} />)}</div>
              <button onClick={() => document.getElementById('resenas-producto')?.scrollIntoView({ behavior: 'smooth' })} className="text-pier-verde hover:underline cursor-pointer">({producto.reviews} reseñas)</button>
            </div>
            <p className="text-gray-600 text-lg mb-8 leading-relaxed">{producto.descripcion}</p>

            <PromoBadge />
            {tieneTamanos && (
              <div className="mb-8">
                <h3 className="font-bold text-pier-verde-oscuro mb-3">Selecciona el tamaño:</h3>
                <div className="grid grid-cols-2 gap-4">
                  <button onClick={() => setTamanoSeleccionado('chico')} className={`p-4 rounded-xl border-2 transition-all ${tamanoSeleccionado === 'chico' ? 'border-pier-verde bg-pier-verde/10' : 'border-gray-200 hover:border-pier-verde/50'}`}>
                    <div className="text-left"><p className="font-bold text-pier-verde-oscuro">Chico</p><p className="text-sm text-gray-500">12 porciones aprox.</p>{tieneDescuento ? (<div className="mt-2"><span className="text-sm text-gray-400 line-through mr-2">${producto.precios.chico}</span><span className="text-xl font-bold text-red-600">${calcularPrecioConDescuento(producto.precios.chico || 0)}</span></div>) : (<p className="text-xl font-bold text-pier-verde mt-2">${producto.precios.chico}</p>)}</div>
                  </button>
                  <button onClick={() => setTamanoSeleccionado('grande')} className={`p-4 rounded-xl border-2 transition-all ${tamanoSeleccionado === 'grande' ? 'border-pier-verde bg-pier-verde/10' : 'border-gray-200 hover:border-pier-verde/50'}`}>
                    <div className="text-left"><p className="font-bold text-pier-verde-oscuro">Grande</p><p className="text-sm text-gray-500">20-25 porciones aprox.</p>{tieneDescuento ? (<div className="mt-2"><span className="text-sm text-gray-400 line-through mr-2">${producto.precios.grande}</span><span className="text-xl font-bold text-red-600">${calcularPrecioConDescuento(producto.precios.grande || 0)}</span></div>) : (<p className="text-xl font-bold text-pier-verde mt-2">${producto.precios.grande}</p>)}</div>
                  </button>
                </div>
              </div>
            )}
            {!tieneTamanos && <div className="mb-8"><p className="text-sm text-gray-500">{porcionesActual}</p>{tieneDescuento ? (<div><span className="text-2xl text-gray-400 line-through mr-3">${precioActual}</span><span className="text-4xl font-bold text-red-600">${precioConDescuento}</span></div>) : (<p className="text-4xl font-bold text-pier-verde">${precioActual}</p>)}</div>}

            <div className="mb-8">
              <h3 className="font-bold text-pier-verde-oscuro mb-3">Cantidad:</h3>
              <div className="flex items-center gap-4">
                <button onClick={() => setCantidad(Math.max(1, cantidad - 1))} className="w-12 h-12 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"><Minus size={20} /></button>
                <span className="text-2xl font-bold w-12 text-center">{cantidad}</span>
                <button onClick={() => setCantidad(cantidad + 1)} className="w-12 h-12 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"><Plus size={20} /></button>
              </div>
            </div>

            <div className="bg-pier-arena/50 rounded-2xl p-6 mb-8">
              <div className="flex justify-between items-center"><span className="text-gray-600">Total:</span>{tieneDescuento ? (<div className="text-right"><span className="text-lg text-gray-400 line-through mr-2">${(precioActual * cantidad).toLocaleString('es-MX')}</span><span className="text-3xl font-bold text-red-600">${(precioConDescuento * cantidad).toLocaleString('es-MX')}</span></div>) : (<span className="text-3xl font-bold text-pier-verde">${(precioActual * cantidad).toLocaleString('es-MX')}</span>)}</div>
              {tieneTamanos && <p className="text-sm text-gray-500 mt-2">{tamanoSeleccionado === 'chico' ? 'Chico' : 'Grande'} × {cantidad}</p>}
            </div>

            <div className="flex gap-4">
              <button onClick={() => mostrarRequiereLogin('agregar al carrito')} className="flex-1 py-4 rounded-full font-bold text-lg flex items-center justify-center gap-2 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white hover:shadow-xl hover:scale-[1.02] transition-all"><ShoppingCart size={24} /> Agregar al Carrito</button>
              <button className="w-14 h-14 rounded-full border-2 border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors"><Share2 size={20} className="text-gray-600" /></button>
            </div>

            <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl">
              <p className="text-sm text-amber-800 flex items-center gap-2"><LogIn size={16} /><span><Link to="/login" className="font-semibold hover:underline">Inicia sesión</Link> o <Link to="/registro" className="font-semibold hover:underline">regístrate</Link> para realizar pedidos</span></p>
            </div>

            <div className="mt-8 pt-8 border-t border-gray-200">
              <div className="grid grid-cols-2 gap-6 text-sm">
                <div><p className="text-gray-500 mb-1">Tiempo de preparación</p><p className="font-semibold text-pier-verde-oscuro">{producto.tiempoPreparacion}</p></div>
                <div><p className="text-gray-500 mb-1">Recoger en</p><p className="font-semibold text-pier-verde-oscuro">Sucursal Principal</p></div>
              </div>
            </div>
          </div>
        </div>

        {/* Quienes compraron esto también llevaron… (sin conexión no hay qué recomendar) */}
        {!vistaDesdeCatalogo && (
          <Recomendaciones variante="detalle" productoId={producto.id} publico alRequerirLogin={() => mostrarRequiereLogin('agregar al carrito')} />
        )}

        {producto.ingredientes.length > 0 && (
          <div data-section="ingredientes" className={`mt-16 bg-white rounded-3xl shadow-xl p-8 transition-all duration-1000 ${visibleSections.has('ingredientes') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-6">Ingredientes Principales</h2>
            <div className="flex flex-wrap gap-3">{producto.ingredientes.map((ing, i) => <span key={i} className="px-4 py-2 bg-pier-verde/10 text-pier-verde rounded-full font-medium">{ing}</span>)}</div>
          </div>
        )}

        {/* Desde el catálogo no se sabe si hay opiniones: nunca un falso «aún no tiene reseñas» */}
        {vistaDesdeCatalogo ? null : resenasProducto.length > 0 ? (
          <>
            <div id="resenas-producto" data-section="resenas" className={`mt-16 bg-white rounded-3xl shadow-xl p-8 transition-all duration-1000 ${visibleSections.has('resenas') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
              <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-8">Opiniones del producto</h2>
              <ResumenCalificacion />
              <div className="space-y-6">{resenasProducto.slice(0, 3).map((resena, idx) => <ResenaItem key={idx} resena={resena} />)}</div>
              {resenasProducto.length > 3 && <button onClick={abrirModalResenas} className="w-full mt-6 py-3.5 border border-gray-200 rounded-xl text-pier-verde font-semibold hover:bg-pier-verde/5 transition-all flex items-center justify-center gap-2">Mostrar todas las opiniones ({resenasProducto.length})</button>}
              <div className="text-center mt-6 pt-6 border-t border-gray-100">
                <button onClick={() => mostrarRequiereLogin('escribir una opinión')} className="inline-flex items-center gap-2 bg-pier-verde text-white px-6 py-3 rounded-full font-semibold hover:bg-pier-verde-oscuro transition-all shadow-md hover:shadow-lg"><Star size={18} /> Escribir una opinión</button>
              </div>
            </div>
            {modalResenas && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={cerrarModalResenas}>
                <div className="absolute inset-0 bg-black/50 backdrop-blur-sm anim-velo" style={{ animation: modalCerrando ? 'overlayOut 0.3s ease-out forwards' : 'overlayIn 0.3s ease-out forwards' }} />
                <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden anim-pop" style={{ animation: modalCerrando ? 'modalSalida 0.3s ease-in forwards' : 'modalEntrada 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards' }} onClick={(e) => e.stopPropagation()}>
                  <style>{`@keyframes modalEntrada{0%{opacity:0;transform:translateY(50px) scale(0.92)}100%{opacity:1;transform:translateY(0) scale(1)}}@keyframes modalSalida{0%{opacity:1;transform:translateY(0) scale(1)}100%{opacity:0;transform:translateY(40px) scale(0.94)}}@keyframes overlayIn{0%{opacity:0}100%{opacity:1}}@keyframes overlayOut{0%{opacity:1}100%{opacity:0}}`}</style>
                  <div className="flex items-center justify-between p-6 border-b border-gray-100 flex-shrink-0"><h2 className="text-xl font-heading font-bold text-pier-verde-oscuro">Opiniones del producto</h2><button onClick={cerrarModalResenas} className="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors"><X size={20} className="text-gray-500" /></button></div>
                  <div className="overflow-y-auto flex-1 p-6">
                    <ResumenCalificacion compacto />
                    <div className="flex flex-wrap items-center gap-3 mt-6 mb-6 pb-4 border-b border-gray-100">
                      <select value={ordenModal} onChange={(e) => setOrdenModal(e.target.value as 'recientes' | 'utiles')} className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white"><option value="recientes">Más recientes</option><option value="utiles">Más útiles</option></select>
                      <select value={filtroModalEstrellas} onChange={(e) => setFiltroModalEstrellas(Number(e.target.value))} className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white"><option value={0}>Todas</option><option value={5}>5★</option><option value={4}>4★</option><option value={3}>3★</option><option value={2}>2★</option><option value={1}>1★</option></select>
                      <span className="text-sm text-gray-400 ml-auto">{resenasModal.length} opinión{resenasModal.length !== 1 ? 'es' : ''}</span>
                    </div>
                    <div className="space-y-1">{resenasModal.length === 0 ? <div className="text-center py-12"><Star className="mx-auto text-gray-300 mb-3" size={36} /><p className="text-gray-500">No hay opiniones con esta calificación</p></div> : resenasModal.map((resena, idx) => <ResenaItem key={idx} resena={resena} compact />)}</div>
                  </div>
                  <div className="p-4 border-t border-gray-100 flex-shrink-0"><button onClick={() => { cerrarModalResenas(); mostrarRequiereLogin('escribir una opinión'); }} className="w-full inline-flex items-center justify-center gap-2 bg-pier-verde text-white py-3 rounded-xl font-semibold hover:bg-pier-verde-oscuro transition-all"><Star size={18} /> Escribir una opinión</button></div>
                </div>
              </div>
            )}
          </>
        ) : (
          <div id="resenas-producto" data-section="resenas" className={`mt-16 bg-white rounded-3xl shadow-xl p-8 transition-all duration-1000 ${visibleSections.has('resenas') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-6">Opiniones del producto</h2>
            <div className="text-center py-10"><Star size={48} className="mx-auto text-gray-300 mb-4" /><p className="text-gray-500 mb-4">Este producto aún no tiene reseñas.</p><button onClick={() => mostrarRequiereLogin('escribir la primera opinión')} className="inline-flex items-center gap-2 bg-pier-verde text-white px-6 py-3 rounded-full font-semibold hover:bg-pier-verde-oscuro transition-all shadow-md hover:shadow-lg"><Star size={18} /> Escribir la primera opinión</button></div>
          </div>
        )}

        {productosRelacionados.length > 0 && (
          <div data-section="relacionados" className={`mt-16 transition-all duration-1000 ${visibleSections.has('relacionados') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-8">También te puede gustar</h2>
            <div className="grid md:grid-cols-3 gap-6">
              {productosRelacionados.map((prod) => (
                <Link key={prod.id} to={`/producto/${prod.id}`} className="group bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all hover:-translate-y-2">
                  <div className="aspect-video overflow-hidden"><img src={prod.imagenes[0]} alt={prod.nombre} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400'; }} /></div>
                  <div className="p-4"><h3 className="font-bold text-pier-verde-oscuro group-hover:text-pier-verde transition-colors">{prod.nombre}</h3><p className="text-pier-verde font-bold mt-2">Desde ${prod.precios.chico ?? prod.precios.unico}</p></div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {mostrarModalLogin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={cerrarModalLogin}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fadeIn anim-velo" />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-scaleIn anim-pop" onClick={(e) => e.stopPropagation()}>
            <button onClick={cerrarModalLogin} className="absolute top-4 right-4 w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors"><X size={20} className="text-gray-500" /></button>
            <div className="text-center">
              <div className="w-16 h-16 bg-pier-verde/10 rounded-full flex items-center justify-center mx-auto mb-4"><LogIn size={32} className="text-pier-verde" /></div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Inicia sesión para continuar</h3>
              <p className="text-gray-500 mb-6">Para <span className="font-semibold text-pier-verde">{accionPendiente}</span> necesitas tener una cuenta.</p>
              <div className="space-y-3">
                <button onClick={irALogin} className="w-full bg-pier-verde text-white py-3 rounded-xl font-bold hover:bg-pier-verde-oscuro transition-colors flex items-center justify-center gap-2"><LogIn size={20} /> Iniciar Sesión</button>
                <Link to="/registro" onClick={cerrarModalLogin} className="block w-full border-2 border-pier-verde text-pier-verde py-3 rounded-xl font-bold hover:bg-pier-verde/5 transition-colors">Crear Cuenta</Link>
                <button onClick={cerrarModalLogin} className="w-full text-gray-500 py-2 text-sm hover:text-gray-700 transition-colors">Continuar explorando</button>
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

export default DetalleProductoPublico;