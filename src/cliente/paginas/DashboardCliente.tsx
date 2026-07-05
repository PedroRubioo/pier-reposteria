import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import {
  Package, Heart, Clock, Star, ChevronRight, Plus, Calendar, MapPin, ShoppingCart, Zap,
  TrendingUp, Flame, Sparkles, Gift, Cake, Coffee, Cookie, IceCream, Cherry, Croissant, RefreshCw
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface ProductoDestacado {
  id: number;
  nombre: string;
  precio_chico: string;
  precio_grande: string | null;
  imagen_url: string | null;
  rating: string;
  reviews: string;
  popular: boolean;
  categoria: string;
}

interface CategoriaConConteo {
  id: number;
  nombre: string;
  total: number;
  imagen_url: string | null;
}

interface PedidoActivo {
  id: number;
  numero: string;
  estado: string;
  total: string;
  created_at: string;
  items: { nombre: string; cantidad: number }[] | null;
}

interface ProductoComprado {
  id: number;
  nombre: string;
  tamano: string | null;
  precio_unitario: string;
  precio_chico: string | null;
  imagen_url: string | null;
  categoria: string | null;
}

interface ProductoNuevo {
  id: number;
  nombre: string;
  precio_chico: string;
  imagen_url: string | null;
  categoria: string;
}

interface PromocionBanner {
  titulo_banner: string;
  subtitulo_banner: string;
  descripcion_banner: string;
  codigo_descuento: string | null;
  fecha_fin: string | null;
}

interface OfertaRelampago {
  id: number;
  producto_nombre: string;
  producto_imagen: string | null;
  precio_original: string;
  precio_oferta: string;
  descuento_porcentaje: string;
  fecha_fin: string;
}

interface PromoTemporada {
  id: number;
  producto_id: number;
  producto_nombre: string;
  producto_imagen: string | null;
  precio_chico: string;
  precio_original: string | null;
  precio_oferta: string | null;
  descuento_porcentaje: string | null;
  nombre_temporada: string | null;
  fecha_fin: string | null;
}

interface PromoDestacado {
  id: number;
  producto_id: number;
  producto_nombre: string;
  producto_imagen: string | null;
  precio_chico: string;
  precio_original: string | null;
  precio_oferta: string | null;
  descuento_porcentaje: string | null;
  badge_destacado: string | null;
  fecha_fin: string | null;
}

const iconosCategorias: Record<string, typeof Cake> = {
  'Pasteles': Cake,
  'Cheesecakes': Cherry,
  'Postres': IceCream,
  'Pays': Croissant,
  'Bebidas Calientes': Coffee,
  'Frappes': Coffee,
  'Galletas': Cookie,
};

const coloresCategorias: Record<string, string> = {
  'Pasteles': 'from-pink-400 to-rose-500',
  'Cheesecakes': 'from-amber-400 to-orange-500',
  'Postres': 'from-purple-400 to-pink-500',
  'Pays': 'from-orange-400 to-red-500',
  'Bebidas Calientes': 'from-stone-500 to-stone-700',
  'Frappes': 'from-cyan-400 to-blue-500',
  'Galletas': 'from-amber-500 to-yellow-500',
};

export default function DashboardCliente() {
  const { user } = useAuth();
  const [cargando, setCargando] = useState(true);
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());

  const [productosDestacados, setProductosDestacados] = useState<ProductoDestacado[]>([]);
  const [productosNuevos, setProductosNuevos] = useState<ProductoNuevo[]>([]);
  const [categorias, setCategorias] = useState<CategoriaConConteo[]>([]);
  const [pedidosActivos, setPedidosActivos] = useState<PedidoActivo[]>([]);
  const [productosComprados, setProductosComprados] = useState<ProductoComprado[]>([]);
  const [promoBanner, setPromoBanner] = useState<PromocionBanner | null>(null);
  const [ofertasRelampago, setOfertasRelampago] = useState<OfertaRelampago[]>([]);
  const [promosTemporada, setPromosTemporada] = useState<PromoTemporada[]>([]);
  const [promosDestacado, setPromosDestacado] = useState<PromoDestacado[]>([]);

  const getToken = () => localStorage.getItem('pierreposteria_token');
  const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

  // Datos al momento: solo la parte viva del dashboard (estado de pedidos activos)
  useAutoRefresh(async () => {
    try {
      const res = await fetch(`${API_URL}/api/pedidos/mis-pedidos`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success) {
        const activos = data.pedidos.filter((p: PedidoActivo) => ['pendiente', 'en_preparacion', 'listo', 'asignado', 'en_camino'].includes(p.estado));
        setPedidosActivos(activos.slice(0, 2));
      }
    } catch { /* silencio: reintenta en el siguiente ciclo */ }
  }, 20000);

  useEffect(() => {
    const cargar = async () => {
      try {
        const [destacadosRes, categoriasRes, pedidosRes, compradosRes, promocionesRes] = await Promise.all([
          fetch(`${API_URL}/api/productos?popular=true&ordenar=rating`),
          fetch(`${API_URL}/api/categorias`),
          fetch(`${API_URL}/api/pedidos/mis-pedidos`, { headers: authHeaders() }),
          fetch(`${API_URL}/api/pedidos/productos-comprados`, { headers: authHeaders() }),
          fetch(`${API_URL}/api/promociones/activas`)
        ]);

        const destacadosData = await destacadosRes.json();
        const categoriasData = await categoriasRes.json();
        const pedidosData = await pedidosRes.json();
        const compradosData = await compradosRes.json();
        const promocionesData = await promocionesRes.json();

        if (destacadosData.success) setProductosDestacados(destacadosData.productos.slice(0, 4));

        if (categoriasData.success) {
          const cats = categoriasData.categorias;
          const conteosRes = await fetch(`${API_URL}/api/productos`);
          const conteosData = await conteosRes.json();
          if (conteosData.success) {
            const conteos: Record<string, number> = {};
            conteosData.productos.forEach((p: { categoria: string }) => { conteos[p.categoria] = (conteos[p.categoria] || 0) + 1; });
            setCategorias(cats.map((c: { id: number; nombre: string; imagen_url?: string | null }) => ({ id: c.id, nombre: c.nombre, total: conteos[c.nombre] || 0, imagen_url: c.imagen_url || null })));
          }
        }

        if (pedidosData.success) {
          const activos = pedidosData.pedidos.filter((p: PedidoActivo) => ['pendiente', 'en_preparacion', 'listo', 'asignado', 'en_camino'].includes(p.estado));
          setPedidosActivos(activos.slice(0, 2));
        }

        if (compradosData.success) setProductosComprados(compradosData.productos.slice(0, 3));

        if (promocionesData.success && promocionesData.promociones.length > 0) {
          const promos = promocionesData.promociones;
          const banner = promos.find((p: { tipo: string }) => p.tipo === 'banner');
          if (banner) {
            setPromoBanner({
              titulo_banner: banner.titulo_banner || 'Promoción Especial',
              subtitulo_banner: banner.subtitulo_banner || '',
              descripcion_banner: banner.descripcion_banner || '',
              codigo_descuento: banner.codigo_descuento,
              fecha_fin: banner.fecha_fin
            });
          }
          const relampagos = promos.filter((p: { tipo: string; producto_nombre: string }) => p.tipo === 'relampago' && p.producto_nombre);
          setOfertasRelampago(relampagos.slice(0, 2));
          const temporada = promos.filter((p: { tipo: string; producto_id: number | null }) => p.tipo === 'temporada' && p.producto_id);
          setPromosTemporada(temporada);
          const destacado = promos.filter((p: { tipo: string; producto_id: number | null }) => p.tipo === 'destacado' && p.producto_id);
          setPromosDestacado(destacado);
        }

        const nuevosRes = await fetch(`${API_URL}/api/productos?ordenar=recientes`);
        const nuevosData = await nuevosRes.json();
        if (nuevosData.success) {
          const nuevos = nuevosData.productos.filter((p: { es_nuevo?: boolean }) => p.es_nuevo);
          setProductosNuevos(nuevos.slice(0, 3).map((p: ProductoDestacado) => ({
            id: p.id, nombre: p.nombre, precio_chico: p.precio_chico,
            imagen_url: p.imagen_url, categoria: p.categoria
          })));
        }
      } catch (error) {
        console.error('Error cargando dashboard:', error);
      } finally { setCargando(false); }
    };
    cargar();
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { const s = entry.target.getAttribute('data-section'); if (s) setVisibleSections(prev => new Set([...prev, s])); } });
    }, { threshold: 0.1 });
    document.querySelectorAll('[data-section]').forEach(s => observer.observe(s));
    return () => observer.disconnect();
  }, [cargando]);

  const agregarAlCarrito = async (productoId: number) => {
    try {
      await fetch(`${API_URL}/api/carrito`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ producto_id: productoId, cantidad: 1, tamano: 'chico' })
      });
    } catch { /* silencio */ }
  };

  const getEstadoLabel = (estado: string) => {
    switch (estado) {
      case 'pendiente': return { label: 'Pendiente', color: 'text-yellow-600 bg-yellow-100' };
      case 'en_preparacion': return { label: 'Preparando', color: 'text-blue-600 bg-blue-100' };
      case 'listo': return { label: 'Listo', color: 'text-green-600 bg-green-100' };
      case 'asignado': return { label: 'Repartidor asignado', color: 'text-indigo-600 bg-indigo-100' };
      case 'en_camino': return { label: 'En camino', color: 'text-amber-600 bg-amber-100' };
      case 'entregado': return { label: 'Entregado', color: 'text-emerald-600 bg-emerald-100' };
      default: return { label: estado, color: 'text-gray-600 bg-gray-100' };
    }
  };

  const tiempoRestante = (fechaFin: string) => {
    const diff = new Date(fechaFin).getTime() - Date.now();
    if (diff <= 0) return 'Expirada';
    const horas = Math.floor(diff / (1000 * 60 * 60));
    const dias = Math.floor(horas / 24);
    if (dias > 0) return `${dias}d ${horas % 24}h`;
    return `${horas}h`;
  };

  const fallbackImg = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400';

  if (cargando) {
    return (<div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-32 flex items-center justify-center"><RefreshCw size={32} className="animate-spin text-pier-verde" /></div>);
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/40 via-white to-pier-arena/20 pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-0">

        {/* Saludo + Pedido Activo */}
        <div data-section="hero" className={`mb-8 transition-all duration-700 ${visibleSections.has('hero') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <div className="bg-gradient-to-r from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro rounded-3xl p-6 md:p-10 shadow-xl">
            <div className="flex flex-col lg:flex-row gap-6 items-start">
              <div className="flex-1">
                <p className="text-white/70 text-sm font-medium mb-1">Bienvenido de vuelta</p>
                <h1 className="text-3xl md:text-4xl font-bold text-white mb-3">Hola, {user?.nombre?.split(' ')[0] || 'Cliente'}</h1>
                <p className="text-white/80 text-lg mb-6">¿Qué antojo dulce tienes hoy? Descubre nuestras deliciosas creaciones.</p>
                <div className="flex flex-wrap gap-4">
                  <div className="bg-white/15 backdrop-blur-sm rounded-2xl px-5 py-3 flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center"><Package className="text-white" size={20} /></div>
                    <div>
                      <p className="text-2xl font-bold text-white">{pedidosActivos.length}</p>
                      <p className="text-white/70 text-xs">Pedidos activos</p>
                    </div>
                  </div>
                  <div className="bg-white/15 backdrop-blur-sm rounded-2xl px-5 py-3 flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center"><Heart className="text-white" size={20} /></div>
                    <div>
                      <p className="text-2xl font-bold text-white">{productosComprados.length}</p>
                      <p className="text-white/70 text-xs">Productos favoritos</p>
                    </div>
                  </div>
                  <div className="bg-white/15 backdrop-blur-sm rounded-2xl px-5 py-3 flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center"><Star className="text-pier-dorado" size={20} /></div>
                    <div>
                      <p className="text-2xl font-bold text-white">{categorias.length}</p>
                      <p className="text-white/70 text-xs">Categorías</p>
                    </div>
                  </div>
                </div>
              </div>
              {pedidosActivos.length > 0 && (
                <Link to="/cliente/pedidos" className="lg:w-96 bg-white rounded-2xl p-5 shadow-2xl hover:shadow-xl transition-all hover:scale-[1.02] border border-white/50">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-pier-verde/10 rounded-xl flex items-center justify-center"><Package className="text-pier-verde" size={22} /></div>
                      <div><p className="text-xs text-gray-500 font-medium">Pedido en curso</p><p className="font-bold text-gray-800 text-lg">#{pedidosActivos[0].numero}</p></div>
                    </div>
                    <span className={`px-3 py-1.5 rounded-full text-xs font-bold ${getEstadoLabel(pedidosActivos[0].estado).color}`}>{getEstadoLabel(pedidosActivos[0].estado).label}</span>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-sm text-gray-600">{pedidosActivos[0].items?.[0]?.nombre || 'Pedido'} {(pedidosActivos[0].items?.length ?? 0) > 1 ? `y ${(pedidosActivos[0].items?.length ?? 0) - 1} más` : ''}</p>
                    <p className="text-pier-verde font-bold text-lg mt-1">${parseFloat(pedidosActivos[0].total).toLocaleString('es-MX')}</p>
                  </div>
                  <div className="flex items-center justify-end mt-3 text-pier-verde text-sm font-medium">
                    <span>Ver detalle</span><ChevronRight size={16} />
                  </div>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Banner Promoción */}
        {promoBanner && (
          <div data-section="promo-principal" className={`mb-8 transition-all duration-700 ${visibleSections.has('promo-principal') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <div className="relative bg-gradient-to-br from-pier-verde to-pier-verde-oscuro rounded-3xl overflow-hidden shadow-xl p-8 md:p-10">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-pier-dorado rounded-lg flex items-center justify-center"><Flame className="text-white" size={18} /></div>
                <span className="bg-white/20 text-white px-3 py-1 rounded-full text-sm font-medium">Oferta activa</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">{promoBanner.titulo_banner}</h2>
              <p className="text-xl text-pier-dorado font-semibold mb-1">{promoBanner.subtitulo_banner}</p>
              <p className="text-white/80 mb-6">{promoBanner.descripcion_banner}</p>
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <Link to="/cliente/productos" className="bg-white text-pier-verde-oscuro px-6 py-3 rounded-full font-bold hover:bg-pier-arena hover:scale-105 transition-all shadow-lg">Ver productos</Link>
                {promoBanner.codigo_descuento && (
                  <div className="flex items-center gap-2 bg-pier-dorado/20 border border-pier-dorado/30 px-4 py-2.5 rounded-full">
                    <Gift size={18} className="text-pier-dorado" /><span className="text-white font-mono font-bold tracking-wide">{promoBanner.codigo_descuento}</span>
                  </div>
                )}
              </div>
              {promoBanner.fecha_fin && <p className="text-white/60 text-sm flex items-center gap-1"><Calendar size={14} /> Válido hasta {new Date(promoBanner.fecha_fin).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}</p>}
            </div>
          </div>
        )}

        {/* Categorías */}
        {categorias.length > 0 && (
          <div data-section="categorias" className={`mb-10 bg-gradient-to-r from-pier-arena/20 via-transparent to-pier-arena/20 rounded-3xl p-6 -mx-2 transition-all duration-700 ${visibleSections.has('categorias') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-gray-800">Explora por categoria</h2>
                <div className="w-12 h-1 bg-pier-verde rounded-full mt-2" />
              </div>
              <Link to="/cliente/productos" className="text-pier-verde hover:text-pier-verde-oscuro text-sm font-medium flex items-center gap-1">Ver todo <ChevronRight size={16} /></Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
              {categorias.map((cat) => {
                const IconComponent = iconosCategorias[cat.nombre] || Cake;
                const color = coloresCategorias[cat.nombre] || 'from-gray-400 to-gray-500';
                return (
                  <Link key={cat.id} to="/cliente/productos" className="group bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all hover:-translate-y-1">
                    {cat.imagen_url ? (
                      <div className="relative h-24 overflow-hidden">
                        <img src={cat.imagen_url} alt={cat.nombre} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                        <div className={`absolute inset-0 bg-gradient-to-t ${color} opacity-40`} />
                        <div className="absolute bottom-2 left-2 w-8 h-8 bg-white/90 rounded-lg flex items-center justify-center shadow-sm"><IconComponent size={16} className="text-gray-700" /></div>
                      </div>
                    ) : (
                      <div className={`h-24 bg-gradient-to-br ${color} flex items-center justify-center group-hover:scale-105 transition-transform`}>
                        <IconComponent size={36} className="text-white drop-shadow-lg" />
                      </div>
                    )}
                    <div className="p-3 text-center">
                      <p className="font-semibold text-gray-800 text-sm">{cat.nombre}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{cat.total} productos</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Ofertas Relámpago */}
        {ofertasRelampago.length > 0 && (
          <div data-section="ofertas" className={`mb-10 transition-all duration-700 ${visibleSections.has('ofertas') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <div className="flex items-center gap-2 mb-6">
              <div className="w-10 h-10 bg-red-500 rounded-xl flex items-center justify-center animate-pulse"><Zap className="text-white fill-white" size={20} /></div>
              <div>
                <h2 className="text-xl font-bold text-gray-800">Ofertas Relampago</h2>
                <div className="w-12 h-1 bg-red-500 rounded-full mt-1" />
                <p className="text-xs text-gray-500 mt-1">Por tiempo limitado</p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {ofertasRelampago.map((oferta) => (
                <div key={oferta.id} className="group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all hover:-translate-y-1">
                  <Link to={`/cliente/producto/${oferta.id}`} className="block">
                    <div className="relative h-40 overflow-hidden">
                      <img src={oferta.producto_imagen || fallbackImg} alt={oferta.producto_nombre} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        onError={(e) => { (e.target as HTMLImageElement).src = fallbackImg; }} />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                      <span className="absolute top-3 left-3 bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                        <Zap size={10} className="fill-white" /> Oferta Relámpago
                      </span>
                      <span className="absolute top-3 right-3 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-full">-{Math.round(parseFloat(oferta.descuento_porcentaje))}%</span>
                    </div>
                  </Link>
                  <div className="p-4">
                    <h3 className="font-bold text-gray-800 group-hover:text-pier-verde transition-colors">{oferta.producto_nombre}</h3>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-lg font-bold text-red-500">${parseFloat(oferta.precio_oferta).toLocaleString('es-MX')}</span>
                      <span className="text-sm text-gray-400 line-through">${parseFloat(oferta.precio_original).toLocaleString('es-MX')}</span>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-xs text-red-500 font-medium flex items-center gap-1"><Clock size={12} /> {tiempoRestante(oferta.fecha_fin)}</span>
                      <button onClick={() => agregarAlCarrito(oferta.id)} className="bg-pier-verde text-white px-4 py-1.5 rounded-full text-sm font-medium hover:bg-pier-verde-oscuro transition-colors flex items-center gap-1">
                        <ShoppingCart size={14} /> Agregar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Promociones de Temporada */}
        {promosTemporada.length > 0 && (
          <div data-section="temporada" className={`mb-10 transition-all duration-700 ${visibleSections.has('temporada') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <div className="flex items-center gap-2 mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-amber-500 rounded-xl flex items-center justify-center"><Calendar className="text-white" size={20} /></div>
              <div>
                <h2 className="text-xl font-bold text-gray-800">Promociones de Temporada</h2>
                <div className="w-12 h-1 bg-orange-400 rounded-full mt-1" />
                <p className="text-xs text-gray-500 mt-1">Sabores de la estacion</p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {promosTemporada.map((promo) => (
                <div key={promo.id} className="group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all hover:-translate-y-1">
                  <Link to={`/cliente/producto/${promo.producto_id}`} className="block">
                    <div className="relative h-40 overflow-hidden">
                      <img src={promo.producto_imagen || fallbackImg} alt={promo.producto_nombre} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        onError={(e) => { (e.target as HTMLImageElement).src = fallbackImg; }} />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                      {promo.nombre_temporada && (
                        <span className="absolute top-3 left-3 bg-gradient-to-r from-orange-400 to-amber-500 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                          <Calendar size={10} /> {promo.nombre_temporada}
                        </span>
                      )}
                      {promo.descuento_porcentaje && parseFloat(promo.descuento_porcentaje) > 0 && (
                        <span className="absolute top-3 right-3 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">-{Math.round(parseFloat(promo.descuento_porcentaje))}%</span>
                      )}
                    </div>
                  </Link>
                  <div className="p-4">
                    <h3 className="font-bold text-gray-800 group-hover:text-pier-verde transition-colors">{promo.producto_nombre}</h3>
                    <div className="flex items-center gap-2 mt-2">
                      {promo.descuento_porcentaje && parseFloat(promo.descuento_porcentaje) > 0 ? (
                        <>
                          <span className="text-lg font-bold text-orange-500">${Math.round(parseFloat(promo.precio_chico) * (1 - parseFloat(promo.descuento_porcentaje) / 100)).toLocaleString('es-MX')}</span>
                          <span className="text-sm text-gray-400 line-through">${parseFloat(promo.precio_chico).toLocaleString('es-MX')}</span>
                        </>
                      ) : (
                        <span className="text-lg font-bold text-pier-verde">${parseFloat(promo.precio_chico).toLocaleString('es-MX')}</span>
                      )}
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      {promo.fecha_fin ? (
                        <p className="text-xs text-orange-500 font-medium flex items-center gap-1"><Clock size={12} /> Hasta {new Date(promo.fecha_fin).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}</p>
                      ) : <span />}
                      <button onClick={() => agregarAlCarrito(promo.producto_id)} className="bg-pier-verde text-white px-4 py-1.5 rounded-full text-sm font-medium hover:bg-pier-verde-oscuro transition-colors flex items-center gap-1">
                        <ShoppingCart size={14} /> Agregar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Productos Destacados (Promo) */}
        {promosDestacado.length > 0 && (
          <div data-section="promo-destacado" className={`mb-10 bg-gradient-to-b from-pier-dorado/10 to-transparent rounded-3xl p-6 -mx-2 transition-all duration-700 ${visibleSections.has('promo-destacado') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <div className="flex items-center gap-2 mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-pier-dorado to-amber-600 rounded-xl flex items-center justify-center"><Sparkles className="text-white" size={20} /></div>
              <div>
                <h2 className="text-xl font-bold text-gray-800">Productos Destacados</h2>
                <div className="w-12 h-1 bg-pier-dorado rounded-full mt-1" />
                <p className="text-xs text-gray-500 mt-1">Seleccionados especialmente para ti</p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {promosDestacado.map((promo) => (
                <Link key={promo.id} to={`/cliente/producto/${promo.producto_id}`} className="group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all hover:-translate-y-1">
                  <div className="relative h-40 overflow-hidden">
                    <img src={promo.producto_imagen || fallbackImg} alt={promo.producto_nombre} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      onError={(e) => { (e.target as HTMLImageElement).src = fallbackImg; }} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
                    <span className="absolute top-3 left-3 bg-gradient-to-r from-pier-dorado to-amber-600 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                      <Sparkles size={10} /> {promo.badge_destacado || 'Destacado'}
                    </span>
                    {promo.descuento_porcentaje && parseFloat(promo.descuento_porcentaje) > 0 && (
                      <span className="absolute top-3 right-3 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">-{Math.round(parseFloat(promo.descuento_porcentaje))}%</span>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-gray-800 group-hover:text-pier-verde transition-colors">{promo.producto_nombre}</h3>
                    <div className="flex items-center gap-2 mt-2">
                      {promo.precio_oferta && parseFloat(promo.precio_oferta) > 0 ? (
                        <>
                          <span className="text-lg font-bold text-pier-dorado">${parseFloat(promo.precio_oferta).toLocaleString('es-MX')}</span>
                          <span className="text-sm text-gray-400 line-through">${parseFloat(promo.precio_original || promo.precio_chico).toLocaleString('es-MX')}</span>
                        </>
                      ) : (
                        <span className="text-lg font-bold text-pier-verde">${parseFloat(promo.precio_chico).toLocaleString('es-MX')}</span>
                      )}
                    </div>
                    {promo.fecha_fin && (
                      <p className="text-xs text-pier-dorado font-medium flex items-center gap-1 mt-2"><Clock size={12} /> Hasta {new Date(promo.fecha_fin).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}</p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Productos Destacados */}
        {productosDestacados.length > 0 && (
          <div data-section="destacados" className={`mb-10 bg-gradient-to-b from-pier-dorado/5 to-transparent rounded-3xl p-6 -mx-2 transition-all duration-700 ${visibleSections.has('destacados') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <div className="flex items-center justify-between mb-6">
              <div>
                <div className="flex items-center gap-2"><TrendingUp className="text-pier-dorado" size={24} /><h2 className="text-xl font-bold text-gray-800">Los mas vendidos</h2></div>
                <div className="w-12 h-1 bg-pier-dorado rounded-full mt-2 ml-8" />
              </div>
              <Link to="/cliente/productos" className="bg-pier-verde/10 text-pier-verde hover:bg-pier-verde hover:text-white px-5 py-2.5 rounded-full text-sm font-semibold flex items-center gap-1.5 transition-all">Ver todos <ChevronRight size={16} /></Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {productosDestacados.map((producto, index) => (
                <Link key={producto.id} to={`/cliente/producto/${producto.id}`}
                  className="group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all hover:-translate-y-1" style={{ transitionDelay: `${index * 50}ms` }}>
                  <div className="relative h-40 overflow-hidden">
                    <img src={producto.imagen_url || fallbackImg} alt={producto.nombre} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      onError={(e) => { (e.target as HTMLImageElement).src = fallbackImg; }} />
                    <span className="absolute top-3 left-3 bg-pier-dorado text-white text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1"><Star size={10} className="fill-white" /> Popular</span>
                    <button className="absolute top-3 right-3 w-8 h-8 bg-white/90 rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                      onClick={(e) => { e.preventDefault(); }}>
                      <Heart size={16} />
                    </button>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-pier-verde font-medium mb-1">{producto.categoria}</p>
                    <h3 className="font-bold text-gray-800 group-hover:text-pier-verde transition-colors">{producto.nombre}</h3>
                    <div className="flex items-center gap-1 mt-1">
                      <Star size={14} className="text-yellow-400 fill-yellow-400" />
                      <span className="text-sm text-gray-600">{parseFloat(producto.rating).toFixed(1)}</span>
                      <span className="text-xs text-gray-400">({producto.reviews})</span>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-lg font-bold text-pier-verde">${parseFloat(producto.precio_chico).toLocaleString('es-MX')}</span>
                      <button className="w-8 h-8 bg-pier-verde text-white rounded-full flex items-center justify-center hover:bg-pier-verde-oscuro transition-colors"
                        onClick={(e) => { e.preventDefault(); agregarAlCarrito(producto.id); }}>
                        <Plus size={16} />
                      </button>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Grid: Novedades + Pide de nuevo */}
        <div className="grid lg:grid-cols-3 gap-6 mb-10">
          {/* Novedades */}
          {productosNuevos.length > 0 && (
            <div data-section="nuevos" className={`lg:col-span-2 transition-all duration-700 ${visibleSections.has('nuevos') ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10'}`}>
              <div className="mb-6">
                <div className="flex items-center gap-2"><Sparkles className="text-purple-500" size={24} /><h2 className="text-xl font-bold text-gray-800">Novedades</h2></div>
                <div className="w-12 h-1 bg-purple-500 rounded-full mt-2 ml-8" />
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                {productosNuevos.map((producto) => (
                  <Link key={producto.id} to={`/cliente/producto/${producto.id}`} className="group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all">
                    <div className="relative h-32 overflow-hidden">
                      <img src={producto.imagen_url || fallbackImg} alt={producto.nombre} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        onError={(e) => { (e.target as HTMLImageElement).src = fallbackImg; }} />
                      <span className="absolute top-2 left-2 bg-purple-500 text-white text-xs font-bold px-2 py-1 rounded-full">Nuevo</span>
                    </div>
                    <div className="p-3">
                      <h3 className="font-bold text-gray-800 text-sm group-hover:text-pier-verde transition-colors">{producto.nombre}</h3>
                      <p className="text-xs text-gray-500 mt-0.5">{producto.categoria}</p>
                      <p className="text-pier-verde font-bold mt-2">${parseFloat(producto.precio_chico).toLocaleString('es-MX')}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Pide de nuevo (productos comprados anteriormente) */}
          <div data-section="pide-de-nuevo" className={`transition-all duration-700 ${visibleSections.has('pide-de-nuevo') ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-10'}`}>
            <div className="flex items-center justify-between mb-6">
              <div>
                <div className="flex items-center gap-2"><Package className="text-pier-verde" size={24} /><h2 className="text-xl font-bold text-gray-800">Pide de nuevo</h2></div>
                <div className="w-12 h-1 bg-pier-verde rounded-full mt-2 ml-8" />
              </div>
              <Link to="/cliente/pedidos" className="text-pier-verde hover:text-pier-verde-oscuro text-sm font-medium">Ver pedidos</Link>
            </div>
            <div className="bg-white rounded-2xl shadow-lg p-4 space-y-3">
              {productosComprados.length > 0 ? productosComprados.map((producto) => (
                <div key={producto.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 transition-colors group">
                  <div className="relative w-20 h-20 flex-shrink-0 rounded-xl overflow-hidden shadow-md">
                    <img src={producto.imagen_url || fallbackImg} alt={producto.nombre} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      onError={(e) => { (e.target as HTMLImageElement).src = fallbackImg; }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-800 group-hover:text-pier-verde transition-colors truncate">{producto.nombre}</h3>
                    <p className="text-xs text-gray-400 mt-0.5">{producto.categoria}</p>
                    <p className="text-pier-verde font-bold mt-1">${parseFloat(producto.precio_chico || producto.precio_unitario).toLocaleString('es-MX')}</p>
                  </div>
                  <button onClick={() => agregarAlCarrito(producto.id)} className="w-11 h-11 bg-pier-verde/10 text-pier-verde rounded-xl flex items-center justify-center hover:bg-pier-verde hover:text-white transition-all hover:scale-105 flex-shrink-0"><Plus size={18} /></button>
                </div>
              )) : (
                <div className="text-center py-6">
                  <Package size={32} className="mx-auto text-gray-300 mb-2" />
                  <p className="text-gray-400 text-sm">Tus compras anteriores aparecerán aquí</p>
                </div>
              )}
              <Link to="/cliente/productos" className="flex items-center justify-center gap-2 p-3 border-2 border-dashed border-gray-200 rounded-xl text-gray-400 hover:border-pier-verde hover:text-pier-verde transition-colors">
                <Plus size={18} /><span className="text-sm font-medium">Explorar productos</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Info tienda */}
        <div data-section="tienda" className={`transition-all duration-700 ${visibleSections.has('tienda') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <div className="bg-gradient-to-r from-pier-verde to-pier-verde-oscuro rounded-3xl p-6 md:p-8 text-white">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center"><MapPin size={32} /></div>
                <div><h3 className="text-xl font-bold">Pier Repostería</h3><p className="text-white/70">Huejutla de Reyes, Hidalgo</p><p className="text-sm text-white/60 flex items-center gap-1 mt-1"><Clock size={14} /> Lun - Sáb: 9:00 AM - 8:00 PM</p></div>
              </div>
              <div className="flex gap-3">
                <Link to="/contacto" className="bg-white/20 backdrop-blur-sm px-6 py-3 rounded-full font-semibold hover:bg-white/30 transition-colors">Contactar</Link>
                <Link to="/conocenos" className="bg-white text-pier-verde px-6 py-3 rounded-full font-semibold hover:bg-pier-arena transition-colors">Conocer más</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}