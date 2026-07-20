import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ShoppingCart, Heart, Star, ChevronLeft, ChevronRight, Plus, Minus, Check, Share2, ThumbsUp, X, Send, AlertCircle, Edit3, Tag, Zap } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import RecomendacionesApriori from '../componentes/RecomendacionesApriori';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// ── Tipos ──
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

interface Resena {
  id?: number;
  usuario_id?: number;
  nombre: string;
  fecha: string;
  rating: number;
  titulo: string;
  comentario: string;
  verificada: boolean;
  util: number;
  respuesta_negocio?: string;
}

interface ProductoRelacionado {
  id: number;
  nombre: string;
  imagenes: string[];
  precios: { chico?: number; grande?: number; unico?: number };
}

const DetalleProductoCliente = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [id]);

  const [producto, setProducto] = useState<ProductoDetalle | null>(null);
  const [tamanoSeleccionado, setTamanoSeleccionado] = useState<'chico' | 'grande' | 'unico'>('chico');
  const [cantidad, setCantidad] = useState(1);
  const [agregadoAlCarrito, setAgregadoAlCarrito] = useState(false);
  const [imagenActiva, setImagenActiva] = useState(0);
  const [imagenAnterior, setImagenAnterior] = useState<number | null>(null);
  const [direccionImg, setDireccionImg] = useState<'izq' | 'der'>('der');
  const [animandoImg, setAnimandoImg] = useState(false);

  const cambiarImagen = (nueva: number, dir?: 'izq' | 'der') => {
    if (nueva === imagenActiva || animandoImg) return;
    setDireccionImg(dir ?? (nueva > imagenActiva ? 'der' : 'izq'));
    setImagenAnterior(imagenActiva);
    setImagenActiva(nueva);
    setAnimandoImg(true);
    setTimeout(() => { setImagenAnterior(null); setAnimandoImg(false); }, 500);
  };

  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const [modalResenas, setModalResenas] = useState(false);
  const [modalCerrando, setModalCerrando] = useState(false);
  const [filtroModalEstrellas, setFiltroModalEstrellas] = useState(0);
  const [ordenModal, setOrdenModal] = useState<'recientes' | 'utiles'>('recientes');

  const [mostrarFormResena, setMostrarFormResena] = useState(false);
  const [resenaCalificacion, setResenaCalificacion] = useState(0);
  const [resenaHover, setResenaHover] = useState(0);
  const [resenaTitulo, setResenaTitulo] = useState('');
  const [resenaComentario, setResenaComentario] = useState('');
  const [resenaEnviada, setResenaEnviada] = useState(false);
  const [resenaEnRevision, setResenaEnRevision] = useState(false);
  const [resenaError, setResenaError] = useState('');
  const [resenasLocales, setResenasLocales] = useState<Resena[]>([]);
  const yaReseno = resenaEnviada || resenasLocales.length > 0;
  const [editandoResena, setEditandoResena] = useState(false);
  const [resenaEditandoId, setResenaEditandoId] = useState<number | null>(null);

  const [likesData, setLikesData] = useState<Record<string, boolean>>({});
  const [likesExtra, setLikesExtra] = useState<Record<string, number>>({});
  const toggleLike = (resenaKey: string) => {
    setLikesData(prev => ({ ...prev, [resenaKey]: !prev[resenaKey] }));
    setLikesExtra(prev => ({ ...prev, [resenaKey]: (prev[resenaKey] || 0) + (likesData[resenaKey] ? -1 : 1) }));
  };

  const [resenasFromAPI, setResenasFromAPI] = useState<Resena[]>([]);
  const [productosRelacionados, setProductosRelacionados] = useState<ProductoRelacionado[]>([]);
  const [esFavorito, setEsFavorito] = useState(false);
  const [promoProducto, setPromoProducto] = useState<{tipo: string; descuento_porcentaje: number | null; precio_oferta: number | null; badge_destacado: string | null; nombre_temporada: string | null} | null>(null);

  const getToken = () => localStorage.getItem('pierreposteria_token');
  const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

  // ID del usuario autenticado (desde AuthContext, no localStorage)
  const currentUserId = user?.id ?? (user as Record<string, unknown>)?._id;

  const iniciarEdicion = () => {
    const resenasProducto = [...resenasLocales, ...resenasFromAPI];
    const miResena = resenasProducto.find(r => r.usuario_id !== undefined && Number(r.usuario_id) === Number(currentUserId));
    if (miResena) {
      const r = miResena;
      setResenaCalificacion(r.rating);
      setResenaTitulo(r.titulo);
      setResenaComentario(r.comentario);
      setEditandoResena(true);
      setResenaEditandoId(r.id || null);
      setMostrarFormResena(true);
      setResenaEnviada(false);
      setTimeout(() => document.getElementById('form-resena-inline')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
    }
  };

  const abrirFormConScroll = () => {
    setMostrarFormResena(true);
    setTimeout(() => document.getElementById('form-resena-inline')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
  };

  const enviarResena = async () => {
    setResenaError('');
    if (resenaCalificacion === 0) { setResenaError('Selecciona una calificación'); return; }
    if (resenaComentario.trim().length < 10) { setResenaError('Tu opinión debe tener al menos 10 caracteres'); return; }

    try {
      const url = editandoResena && resenaEditandoId
        ? `${API_URL}/api/resenas/${resenaEditandoId}`
        : `${API_URL}/api/resenas`;
      const method = editandoResena && resenaEditandoId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method, headers: authHeaders(),
        body: JSON.stringify({ producto_id: Number(id), rating: resenaCalificacion, titulo: resenaTitulo || null, comentario: resenaComentario })
      });
      const data = await res.json();
      if (data.success) {
        const nueva: Resena = {
          id: data.resena.id,
          usuario_id: data.resena.usuario_id ?? Number(currentUserId),
          nombre: `${user?.nombre || ''} ${user?.apellido?.charAt(0) || ''}.`,
          fecha: new Date().toISOString(),
          rating: resenaCalificacion,
          titulo: resenaTitulo.trim(),
          comentario: resenaComentario.trim(),
          verificada: data.resena.verificada,
          util: 0
        };
        const enRevision = data.message?.includes('validación manual') || data.resena?.estado === 'pendiente';
        if (!enRevision) setResenasLocales([nueva]);
        setResenaEnviada(true);
        setResenaEnRevision(enRevision);
        setMostrarFormResena(false);
        setEditandoResena(false);
        setResenaTitulo(''); setResenaComentario(''); setResenaCalificacion(0);
      } else {
        setResenaError(data.message || 'Error al enviar reseña');
      }
    } catch { setResenaError('Error de conexión'); }
  };

  const abrirModal = () => { setModalResenas(true); setModalCerrando(false); document.body.style.overflow = 'hidden'; };
  const cerrarModal = () => {
    if (modalCerrando) return;
    setModalCerrando(true);
    setTimeout(() => { setModalResenas(false); setModalCerrando(false); document.body.style.overflow = ''; }, 320);
  };

  useEffect(() => { return () => { document.body.style.overflow = ''; }; }, []);

  // Cargar producto
  useEffect(() => {
    const cargarProducto = async () => {
      try {
        const [prodRes, favRes] = await Promise.all([
          fetch(`${API_URL}/api/productos/${id}`),
          fetch(`${API_URL}/api/favoritos/ids`, { headers: authHeaders() })
        ]);
        const data = await prodRes.json();
        const favData = await favRes.json();

        if (data.success && data.producto) {
          const p = data.producto;
          const fallbackImg = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600';
          const galeriaImgs: string[] = p.imagenes && Array.isArray(p.imagenes)
            ? p.imagenes.map((img: { url?: string }) => img.url || String(img))
            : [];
          const principal = p.imagen_url || fallbackImg;
          const imagenes: string[] = [principal, ...galeriaImgs.filter(url => url !== principal)];

          const prod: ProductoDetalle = {
            id: p.id, nombre: p.nombre, categoria: p.categoria, descripcion: p.descripcion || '', imagenes,
            rating: Math.round(parseFloat(p.rating_promedio) || 0), reviews: parseInt(p.reviews) || 0,
            precios: p.precio_grande ? { chico: parseFloat(p.precio_chico), grande: parseFloat(p.precio_grande) } : { unico: parseFloat(p.precio_chico) },
            porciones: p.precio_grande ? { chico: '12 porciones aprox.', grande: '20-25 porciones aprox.' } : { unico: '1 porción' },
            ingredientes: p.ingredientes || [], tiempoPreparacion: '24-48 horas', popular: p.popular,
            sabor: p.sabor || null, tipo: p.tipo || null
          };
          setProducto(prod);
          setImagenActiva(0); setCantidad(1);
          if (!p.precio_grande) setTamanoSeleccionado('unico'); else setTamanoSeleccionado('chico');

          if (data.resenas?.length > 0) {
            setResenasFromAPI(data.resenas.map((r: { id: number; usuario_id: number; rating: number; titulo: string; comentario: string; verificada: boolean; util_count: number; created_at: string; autor_nombre: string; autor_apellido: string; respuesta_negocio?: string }) => ({
              id: r.id, usuario_id: r.usuario_id,
              nombre: `${r.autor_nombre} ${r.autor_apellido?.charAt(0) || ''}.`,
              fecha: r.created_at, rating: r.rating, titulo: r.titulo || '',
              comentario: r.comentario, verificada: r.verificada, util: r.util_count || 0,
              respuesta_negocio: r.respuesta_negocio || undefined
            })));
          } else { setResenasFromAPI([]); }

          if (data.relacionados?.length > 0) {
            setProductosRelacionados(data.relacionados.map((r: { id: number; nombre: string; imagen_url: string; precio_chico: string; precio_grande: string }) => ({
              id: r.id, nombre: r.nombre,
              imagenes: [r.imagen_url || fallbackImg],
              precios: r.precio_grande ? { chico: parseFloat(r.precio_chico), grande: parseFloat(r.precio_grande) } : { unico: parseFloat(r.precio_chico) }
            })));
          } else { setProductosRelacionados([]); }
        }
        if (favData.success) setEsFavorito(favData.ids.includes(Number(id)));
      } catch (error) { console.error('Error cargando producto:', error); }
    };
    if (id) {
      cargarProducto();
      fetch(`${API_URL}/api/promociones/activas`).then(r => r.json()).then(d => {
        if (d.success) {
          const promo = d.promociones.find((p: {producto_id: number}) => p.producto_id === Number(id));
          if (promo) setPromoProducto(promo); else setPromoProducto(null);
        }
      }).catch(() => {});
    }
  }, [id]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { const s = entry.target.getAttribute('data-section'); if (s) setVisibleSections(prev => new Set([...prev, s])); } });
    }, { threshold: 0.1 });
    document.querySelectorAll('[data-section]').forEach(s => observer.observe(s));
    return () => observer.disconnect();
  }, [producto]);

  if (!producto) {
    return (<div className="min-h-screen flex items-center justify-center bg-pier-arena/30"><div className="text-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pier-verde mx-auto mb-4"></div><p className="text-gray-600">Cargando producto...</p></div></div>);
  }

  const precioActual = producto.precios[tamanoSeleccionado] || producto.precios.unico || 0;
  const porcionesActual = producto.porciones[tamanoSeleccionado] || producto.porciones.unico || '';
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

  const handleAgregarCarrito = async () => {
    try {
      const res = await fetch(`${API_URL}/api/carrito`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ producto_id: producto.id, cantidad, tamano: tamanoSeleccionado === 'unico' ? 'chico' : tamanoSeleccionado })
      });
      const data = await res.json();
      if (data.success) { setAgregadoAlCarrito(true); setTimeout(() => setAgregadoAlCarrito(false), 2000); }
    } catch (error) { console.error('Error agregando al carrito:', error); }
  };

  const toggleFavoritoAPI = async () => {
    try {
      if (esFavorito) {
        await fetch(`${API_URL}/api/favoritos/${producto.id}`, { method: 'DELETE', headers: authHeaders() });
        setEsFavorito(false);
      } else {
        await fetch(`${API_URL}/api/favoritos/${producto.id}`, { method: 'POST', headers: authHeaders() });
        setEsFavorito(true);
      }
    } catch (error) { console.error('Error toggle favorito:', error); }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-pier-verde hover:text-pier-verde-oscuro transition-colors font-medium"><ChevronLeft size={20} /> Volver</button>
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
              <button onClick={toggleFavoritoAPI} className="absolute top-4 right-4 w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:scale-110 transition-transform">
                <Heart size={24} className={esFavorito ? 'fill-red-500 text-red-500' : 'text-gray-400'} />
              </button>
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

            <div className="flex gap-3">
              <button onClick={handleAgregarCarrito} disabled={agregadoAlCarrito}
                className={`flex-1 py-4 rounded-full font-bold text-lg flex items-center justify-center gap-2 transition-all ${agregadoAlCarrito ? 'bg-green-500 text-white' : 'bg-white border-2 border-pier-verde text-pier-verde hover:bg-pier-verde/5'}`}>
                {agregadoAlCarrito ? <><Check size={24} /> ¡Agregado!</> : <><ShoppingCart size={24} /> Agregar al Carrito</>}
              </button>
              <button onClick={async () => { if (!agregadoAlCarrito) await handleAgregarCarrito(); navigate('/cliente/checkout'); }}
                className="flex-1 py-4 rounded-full font-bold text-lg flex items-center justify-center gap-2 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white hover:shadow-xl hover:scale-[1.02] transition-all">
                Comprar Ahora
              </button>
              <button className="w-14 h-14 rounded-full border-2 border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors flex-shrink-0"><Share2 size={20} className="text-gray-600" /></button>
            </div>

            <div className="mt-8 pt-8 border-t border-gray-200">
              <div className="grid grid-cols-2 gap-6 text-sm">
                <div><p className="text-gray-500 mb-1">Tiempo de preparación</p><p className="font-semibold text-pier-verde-oscuro">{producto.tiempoPreparacion}</p></div>
                <div><p className="text-gray-500 mb-1">Recoger en</p><p className="font-semibold text-pier-verde-oscuro">Sucursal Principal</p></div>
              </div>
            </div>
          </div>
        </div>

        {/* Quienes compraron esto también llevaron… (reglas de asociación) */}
        <RecomendacionesApriori variante="detalle" nombreProducto={producto.nombre} categoria={producto.categoria} excluirIds={[producto.id]} />

        {/* Ingredientes */}
        {producto.ingredientes.length > 0 && (
          <div data-section="ingredientes" className={`mt-16 bg-white rounded-3xl shadow-xl p-8 transition-all duration-1000 ${visibleSections.has('ingredientes') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-6">Ingredientes Principales</h2>
            <div className="flex flex-wrap gap-3">{producto.ingredientes.map((ing, i) => <span key={i} className="px-4 py-2 bg-pier-verde/10 text-pier-verde rounded-full font-medium">{ing}</span>)}</div>
          </div>
        )}

        {/* Reseñas */}
        {(() => {
          const resenasProducto: Resena[] = [...resenasLocales, ...resenasFromAPI];
          const distribucion = [5, 4, 3, 2, 1].map(s => { const c = resenasProducto.filter(r => r.rating === s).length; return { stars: s, count: c, pct: resenasProducto.length > 0 ? Math.round((c / resenasProducto.length) * 100) : 0 }; });
          const promedioReal = resenasProducto.length > 0 ? (resenasProducto.reduce((a, r) => a + r.rating, 0) / resenasProducto.length).toFixed(1) : '0.0';
          const resenasModal = resenasProducto.filter(r => filtroModalEstrellas === 0 || r.rating === filtroModalEstrellas).sort((a, b) => ordenModal === 'utiles' ? b.util - a.util : new Date(b.fecha).getTime() - new Date(a.fecha).getTime());

          const ResenaItem = ({ resena, compact = false }: { resena: Resena; compact?: boolean }) => {
            const likeKey = `${producto.id}-${resena.id || resena.nombre}-${resena.fecha}`;
            const liked = likesData[likeKey] || false;
            const extraLikes = likesExtra[likeKey] || 0;
            // Identificar reseña propia: comparar usuario_id con el ID del usuario autenticado
            const esPropia = resena.usuario_id !== undefined && currentUserId !== undefined && Number(resena.usuario_id) === Number(currentUserId);
            return (
              <div className={`${compact ? 'py-5' : 'pb-6'} border-b border-gray-100 last:border-0`}>
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className={`${compact ? 'w-9 h-9 text-sm' : 'w-10 h-10'} bg-gradient-to-br ${esPropia ? 'from-pier-verde to-pier-verde-oscuro' : 'from-pier-dorado to-pier-dorado-oscuro'} rounded-full flex items-center justify-center text-white font-bold flex-shrink-0`}>{resena.nombre.charAt(0)}</div>
                    <div>
                      <div className="flex items-center gap-2"><p className="font-semibold text-pier-verde-oscuro text-sm">{resena.nombre}</p>{esPropia && <span className="text-[10px] bg-pier-verde/10 text-pier-verde px-2 py-0.5 rounded-full font-semibold">Tú</span>}</div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="flex gap-0.5">{[...Array(5)].map((_, i) => <Star key={i} size={12} className={i < resena.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} />)}</div>
                        {resena.verificada && <span className="text-xs text-pier-verde flex items-center gap-0.5"><Check size={10} /> Compra verificada</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {esPropia && !compact && <button onClick={iniciarEdicion} className="text-xs text-pier-dorado hover:text-pier-dorado-oscuro flex items-center gap-1 transition-colors"><Edit3 size={12} /> Editar</button>}
                    <span className="text-xs text-gray-400 flex-shrink-0">{new Date(resena.fecha).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  </div>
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
                  {!esPropia && <button onClick={() => toggleLike(likeKey)} className={`flex items-center gap-1.5 text-xs mt-2 transition-all ${liked ? 'text-pier-verde font-semibold' : 'text-gray-400 hover:text-pier-verde'}`}><ThumbsUp size={12} className={`transition-transform ${liked ? 'scale-110 fill-pier-verde' : ''}`} /> Útil ({resena.util + extraLikes})</button>}
                </div>
              </div>
            );
          };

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
                    <span className="text-xs text-gray-500 w-6 text-right">{stars}★</span>
                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden"><div className="h-full bg-yellow-400 rounded-full transition-all duration-500" style={{ width: `${pct}%` }}></div></div>
                    <span className="text-xs text-gray-400 w-6">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          );

          // Form de reseña inline (no como componente para evitar re-mount y perder focus)
          const formResenaJSX = (esPrimera = false) => (
            <div id="form-resena-inline" className="bg-pier-arena/30 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between"><h3 className="text-lg font-bold text-pier-verde-oscuro">{editandoResena ? 'Editar tu reseña' : esPrimera ? `Sé el primero en opinar sobre ${producto.nombre}` : `Tu opinión sobre ${producto.nombre}`}</h3><button onClick={() => { setMostrarFormResena(false); setResenaError(''); }} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"><X size={18} /></button></div>
              <div><p className="text-sm font-semibold text-gray-700 mb-2">Calificación</p><div className="flex items-center gap-1">{[1,2,3,4,5].map(s => <button key={s} onMouseEnter={() => setResenaHover(s)} onMouseLeave={() => setResenaHover(0)} onClick={() => setResenaCalificacion(s)} className="transition-transform hover:scale-125"><Star size={28} className={`${(resenaHover||resenaCalificacion)>=s?'fill-yellow-400 text-yellow-400':'text-gray-300'} transition-colors`} /></button>)}{resenaCalificacion > 0 && <span className="ml-2 text-sm text-gray-500">{resenaCalificacion === 5 ? 'Excelente' : resenaCalificacion === 4 ? 'Muy bueno' : resenaCalificacion === 3 ? 'Bueno' : resenaCalificacion === 2 ? 'Regular' : 'Malo'}</span>}</div></div>
              <div><label className="block text-sm font-semibold text-gray-700 mb-1.5">Título de tu reseña</label><input type="text" value={resenaTitulo} onChange={e => setResenaTitulo(e.target.value)} placeholder="Ej: ¡Increíble sabor!" maxLength={80} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde transition-all" /></div>
              <div><label className="block text-sm font-semibold text-gray-700 mb-1.5">Tu opinión</label><textarea value={resenaComentario} onChange={e => setResenaComentario(e.target.value)} placeholder="Cuéntanos tu experiencia con este producto..." rows={4} maxLength={500} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde transition-all resize-none" /><p className="text-xs text-gray-400 text-right mt-1">{resenaComentario.length}/500</p></div>
              {resenaError && <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 px-4 py-2.5 rounded-xl"><AlertCircle size={16} />{resenaError}</div>}
              <div className="flex gap-3"><button onClick={() => { setMostrarFormResena(false); setResenaError(''); }} className="flex-1 py-3 border border-gray-200 rounded-xl text-gray-600 font-semibold hover:bg-gray-50 transition-all">Cancelar</button><button onClick={enviarResena} className="flex-1 py-3 bg-pier-verde text-white rounded-xl font-semibold hover:bg-pier-verde-oscuro transition-all flex items-center justify-center gap-2"><Send size={16} /> {editandoResena ? 'Guardar cambios' : 'Publicar reseña'}</button></div>
            </div>
          );

          return resenasProducto.length > 0 ? (
            <>
              <div id="resenas-producto" data-section="resenas" className={`mt-16 bg-white rounded-3xl shadow-xl p-8 transition-all duration-1000 ${visibleSections.has('resenas') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
                <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-8">Opiniones del producto</h2>
                <ResumenCalificacion />
                <div className="space-y-6">{resenasProducto.slice(0, 3).map((r, i) => <ResenaItem key={i} resena={r} />)}</div>
                {resenasProducto.length > 3 && <button onClick={abrirModal} className="w-full mt-6 py-3.5 border border-gray-200 rounded-xl text-pier-verde font-semibold hover:bg-pier-verde/5 transition-all flex items-center justify-center gap-2">Mostrar todas ({resenasProducto.length})</button>}
                <div className="mt-6 pt-6 border-t border-gray-100">
                  {resenaEnviada ? <div className={`flex items-center justify-center gap-3 py-4 rounded-xl ${resenaEnRevision ? 'bg-yellow-50' : 'bg-green-50'}`}>{resenaEnRevision ? <AlertCircle size={20} className="text-yellow-600" /> : <Check size={20} className="text-green-600" />}<p className={`font-semibold ${resenaEnRevision ? 'text-yellow-700' : 'text-green-700'}`}>{resenaEnRevision ? 'Tu reseña está en revisión antes de publicarse' : '¡Gracias por tu opinión!'}</p></div>
                  : mostrarFormResena ? formResenaJSX()
                  : !yaReseno ? <div className="text-center"><button onClick={abrirFormConScroll} className="inline-flex items-center gap-2 bg-pier-verde text-white px-6 py-3 rounded-full font-semibold hover:bg-pier-verde-oscuro transition-all shadow-md hover:shadow-lg"><Star size={18} /> Escribir una opinión</button></div>
                  : null}
                </div>
              </div>

              {modalResenas && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={cerrarModal}>
                  <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" style={{ animation: modalCerrando ? 'overlayOut 0.3s ease-out forwards' : 'overlayIn 0.3s ease-out forwards' }} />
                  <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden" style={{ animation: modalCerrando ? 'modalSalida 0.3s ease-in forwards' : 'modalEntrada 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards' }} onClick={e => e.stopPropagation()}>
                    <style>{`@keyframes modalEntrada{0%{opacity:0;transform:translateY(50px) scale(0.92)}100%{opacity:1;transform:translateY(0) scale(1)}}@keyframes modalSalida{0%{opacity:1;transform:translateY(0) scale(1)}100%{opacity:0;transform:translateY(40px) scale(0.94)}}@keyframes overlayIn{0%{opacity:0}100%{opacity:1}}@keyframes overlayOut{0%{opacity:1}100%{opacity:0}}`}</style>
                    <div className="flex items-center justify-between p-6 border-b border-gray-100 flex-shrink-0"><h2 className="text-xl font-heading font-bold text-pier-verde-oscuro">Opiniones</h2><button onClick={cerrarModal} className="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center"><X size={20} className="text-gray-500" /></button></div>
                    <div className="overflow-y-auto flex-1 p-6">
                      <ResumenCalificacion compacto />
                      <div className="flex flex-wrap items-center gap-3 mt-6 mb-6 pb-4 border-b border-gray-100">
                        <select value={ordenModal} onChange={e => setOrdenModal(e.target.value as 'recientes' | 'utiles')} className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white"><option value="recientes">Más recientes</option><option value="utiles">Más útiles</option></select>
                        <select value={filtroModalEstrellas} onChange={e => setFiltroModalEstrellas(Number(e.target.value))} className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white"><option value={0}>Todas</option><option value={5}>5★</option><option value={4}>4★</option><option value={3}>3★</option><option value={2}>2★</option><option value={1}>1★</option></select>
                        <span className="text-sm text-gray-400 ml-auto">{resenasModal.length} opiniones</span>
                      </div>
                      <div className="space-y-1">{resenasModal.length === 0 ? <div className="text-center py-12"><Star className="mx-auto text-gray-300 mb-3" size={36} /><p className="text-gray-500">Sin opiniones con este filtro</p></div> : resenasModal.map((r, i) => <ResenaItem key={i} resena={r} compact />)}</div>
                    </div>
                    <div className="p-4 border-t border-gray-100 flex-shrink-0"><button onClick={() => { cerrarModal(); abrirFormConScroll(); }} className="w-full inline-flex items-center justify-center gap-2 bg-pier-verde text-white py-3 rounded-xl font-semibold hover:bg-pier-verde-oscuro transition-all"><Star size={18} /> Escribir una opinión</button></div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div id="resenas-producto" data-section="resenas" className={`mt-16 bg-white rounded-3xl shadow-xl p-8 transition-all duration-1000 ${visibleSections.has('resenas') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
              <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-6">Opiniones del producto</h2>
              {resenaEnviada ? <div className={`flex items-center justify-center gap-3 py-6 rounded-xl ${resenaEnRevision ? 'bg-yellow-50' : 'bg-green-50'}`}>{resenaEnRevision ? <AlertCircle size={20} className="text-yellow-600" /> : <Check size={20} className="text-green-600" />}<p className={`font-semibold ${resenaEnRevision ? 'text-yellow-700' : 'text-green-700'}`}>{resenaEnRevision ? 'Tu reseña está en revisión antes de publicarse' : '¡Gracias! Tu reseña fue enviada.'}</p></div>
              : mostrarFormResena ? formResenaJSX(true)
              : <div className="text-center py-10"><Star size={48} className="mx-auto text-gray-300 mb-4" /><p className="text-gray-500 mb-4">Sin reseñas aún. ¡Sé el primero!</p><button onClick={abrirFormConScroll} className="inline-flex items-center gap-2 bg-pier-verde text-white px-6 py-3 rounded-full font-semibold hover:bg-pier-verde-oscuro transition-all shadow-md hover:shadow-lg"><Star size={18} /> Escribir la primera opinión</button></div>}
            </div>
          );
        })()}

        {/* Relacionados */}
        {productosRelacionados.length > 0 && (
          <div data-section="relacionados" className={`mt-16 transition-all duration-1000 ${visibleSections.has('relacionados') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-8">También te puede gustar</h2>
            <div className="grid md:grid-cols-3 gap-6">
              {productosRelacionados.map(prod => (
                <Link key={prod.id} to={`/cliente/producto/${prod.id}`} className="group bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all hover:-translate-y-2">
                  <div className="aspect-video overflow-hidden"><img src={prod.imagenes[0]} alt={prod.nombre} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" onError={e => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400'; }} /></div>
                  <div className="p-4"><h3 className="font-bold text-pier-verde-oscuro group-hover:text-pier-verde transition-colors">{prod.nombre}</h3><p className="text-pier-verde font-bold mt-2">Desde ${prod.precios.chico || prod.precios.unico}</p></div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default DetalleProductoCliente;