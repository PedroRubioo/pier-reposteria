import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search, Plus, X, Check, AlertTriangle, Trash2, Eye, EyeOff, Edit3, Save,
  Sparkles, TrendingUp, Gift, Tag,
  ChevronDown, ChevronUp, Info, Timer, Megaphone, Zap, Leaf
} from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

// ============================================
// TIPOS
// ============================================
type TipoPromocion = 'nuevo' | 'relampago' | 'temporada' | 'destacado' | 'banner';
type EstadoPromocion = 'activa' | 'programada' | 'vencida' | 'pausada';
type BadgeDestacado = 'mas_vendido' | 'popular' | 'favorito' | 'premium';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface Promocion {
  id: number;
  tipo: TipoPromocion;
  producto_id: number;
  producto_nombre: string;
  producto_imagen: string;
  estado: EstadoPromocion;
  created_at: string;
  descuento_porcentaje?: number;
  precio_original?: number;
  precio_oferta?: number;
  precio_chico?: number;
  precio_grande?: number | null;
  fecha_inicio?: string;
  fecha_fin?: string;
  nombre_temporada?: string;
  badge_destacado?: BadgeDestacado;
  titulo_banner?: string;
  subtitulo_banner?: string;
  descripcion_banner?: string;
  codigo_descuento?: string;
  fecha_expiracion_nuevo?: string;
  descuento_porcentaje_banner?: number;
}

// ============================================
// CONFIG
// ============================================
const TIPOS_PROMO = [
  {
    value: 'nuevo' as TipoPromocion, label: 'Producto Nuevo', icon: Sparkles,
    color: 'bg-purple-50 text-purple-700 border-purple-200', iconColor: 'text-purple-500', bgColor: 'bg-purple-500',
    descripcion: 'Badge "Nuevo" visible por máximo 14 días. Se retira automáticamente.',
  },
  {
    value: 'relampago' as TipoPromocion, label: 'Oferta Relámpago', icon: Zap,
    color: 'bg-red-50 text-red-700 border-red-200', iconColor: 'text-red-500', bgColor: 'bg-red-500',
    descripcion: 'Descuento por tiempo limitado (máx. 72 horas). Con temporizador visible.',
  },
  {
    value: 'temporada' as TipoPromocion, label: 'De Temporada', icon: Leaf,
    color: 'bg-orange-50 text-orange-700 border-orange-200', iconColor: 'text-orange-500', bgColor: 'bg-orange-500',
    descripcion: 'Producto de temporada con duración de semanas o meses.',
  },
  {
    value: 'destacado' as TipoPromocion, label: 'Destacado', icon: TrendingUp,
    color: 'bg-amber-50 text-amber-700 border-amber-200', iconColor: 'text-amber-500', bgColor: 'bg-amber-500',
    descripcion: 'Badge especial sin fecha límite. Máximo 6 productos destacados a la vez.',
  },
  {
    value: 'banner' as TipoPromocion, label: 'Banner Promocional', icon: Megaphone,
    color: 'bg-green-50 text-green-700 border-green-200', iconColor: 'text-green-600', bgColor: 'bg-pier-verde',
    descripcion: 'Promoción principal del dashboard. Solo 1 banner activo a la vez.',
  },
];

const BADGES_DESTACADO: { value: BadgeDestacado; label: string; color: string }[] = [
  { value: 'mas_vendido', label: 'Más vendido', color: 'bg-red-500' },
  { value: 'popular', label: 'Popular', color: 'bg-pier-dorado' },
  { value: 'favorito', label: 'Favorito', color: 'bg-pink-500' },
  { value: 'premium', label: 'Premium', color: 'bg-purple-500' },
];

const ESTACIONALES = ['Primavera', 'Verano', 'Otoño', 'Invierno'];
const TEMPORADAS_DEFAULT = ['Primavera', 'Verano', 'Otoño', 'Invierno', 'San Valentín', 'Día de las Madres', 'Día de Muertos', 'Navidad', 'Año Nuevo'];



const generarCodigoAleatorio = (): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let codigo = 'PIER-';
  for (let i = 0; i < 6; i++) codigo += chars.charAt(Math.floor(Math.random() * chars.length));
  return codigo;
};

// ============================================
// COMPONENTE
// ============================================
const GestionPromociones = () => {
  const [promociones, setPromociones] = useState<Promocion[]>([]);
  const [productosDisponibles, setProductosDisponibles] = useState<{id: number; nombre: string; precio_chico: string; imagen_url: string | null}[]>([]);
  const [temporadasDB, setTemporadasDB] = useState<string[]>(TEMPORADAS_DEFAULT);

  const anioActual = new Date().getFullYear();
  const temporadasConAnio = temporadasDB.map(t => ESTACIONALES.includes(t) ? `${t} ${anioActual}` : t);

  const cargarPromociones = async () => {
    try {
      const [promoRes, prodRes, tempRes] = await Promise.all([
        fetch(`${API_URL}/api/promociones`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` } }),
        // Con token para que el service worker no lo sirva desde la caché
        fetch(`${API_URL}/api/productos`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` } }),
        fetch(`${API_URL}/api/configuracion/promociones`)
      ]);
      const promoData = await promoRes.json();
      const prodData = await prodRes.json();
      const tempData = await tempRes.json();
      if (promoData.success) setPromociones(promoData.promociones);
      if (prodData.success) setProductosDisponibles(prodData.productos);
      if (tempData.success && Array.isArray(tempData.config?.temporadas)) setTemporadasDB(tempData.config.temporadas);
    } catch { console.error('Error cargando promociones'); }
  };
  useEffect(() => { cargarPromociones(); }, []);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(cargarPromociones, 60000);

  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [modalCrear, setModalCrear] = useState(false);
  const [modalEliminar, setModalEliminar] = useState<Promocion | null>(null);
  const [editandoPromo, setEditandoPromo] = useState<Promocion | null>(null);
  const [editDescuento, setEditDescuento] = useState('');
  const [editFechaInicio, setEditFechaInicio] = useState('');
  const [editFechaFin, setEditFechaFin] = useState('');
  const [editTemporada, setEditTemporada] = useState('');
  const [editBadge, setEditBadge] = useState('');
  const [editTituloBanner, setEditTituloBanner] = useState('');
  const [editSubtituloBanner, setEditSubtituloBanner] = useState('');
  const [editDescripcionBanner, setEditDescripcionBanner] = useState('');
  const [editCodigoDescuento, setEditCodigoDescuento] = useState('');
  const [expandido, setExpandido] = useState<number | null>(null);
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);

  const [formTipo, setFormTipo] = useState<TipoPromocion | ''>('');
  const [formProductoId, setFormProductoId] = useState<number | ''>('');
  const [formDescuento, setFormDescuento] = useState('');
  const [formFechaInicio, setFormFechaInicio] = useState('');
  const [formFechaFin, setFormFechaFin] = useState('');
  const [formTemporada, setFormTemporada] = useState('');
  const [formBadge, setFormBadge] = useState<BadgeDestacado | ''>('');
  const [formTituloBanner, setFormTituloBanner] = useState('');
  const [formSubtituloBanner, setFormSubtituloBanner] = useState('');
  const [formDescripcionBanner, setFormDescripcionBanner] = useState('');
  const [formCodigoDescuento, setFormCodigoDescuento] = useState('');
  const [formDescuentoBanner, setFormDescuentoBanner] = useState('');
  const [busquedaProducto, setBusquedaProducto] = useState('');

  const mostrarToast = useCallback((mensaje: string, tipo: 'exito' | 'error') => {
    setToast({ mensaje, tipo });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const resetForm = () => {
    setFormTipo(''); setFormProductoId(''); setFormDescuento(''); setFormFechaInicio(''); setFormFechaFin('');
    setFormTemporada(''); setFormBadge(''); setFormTituloBanner(''); setFormSubtituloBanner('');
    setFormDescripcionBanner(''); setFormCodigoDescuento(''); setFormDescuentoBanner(''); setBusquedaProducto('');
  };

  const promosFiltradas = useMemo(() => {
    return promociones.filter(p => {
      const matchBusqueda = (p.producto_nombre || p.titulo_banner || '').toLowerCase().includes(busqueda.toLowerCase());
      const matchTipo = filtroTipo === 'todos' || p.tipo === filtroTipo;
      return matchBusqueda && matchTipo;
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [promociones, busqueda, filtroTipo]);

  const stats = useMemo(() => ({
    nuevos: promociones.filter(p => p.tipo === 'nuevo' && p.estado === 'activa').length,
    relampago: promociones.filter(p => p.tipo === 'relampago' && p.estado === 'activa').length,
    temporada: promociones.filter(p => p.tipo === 'temporada' && p.estado === 'activa').length,
    destacados: promociones.filter(p => p.tipo === 'destacado' && p.estado === 'activa').length,
    banner: promociones.filter(p => p.tipo === 'banner' && p.estado === 'activa').length,
  }), [promociones]);

  const productosFiltrados = useMemo(() => {
    if (!busquedaProducto) return productosDisponibles;
    return productosDisponibles.filter(p => (p.nombre || '').toLowerCase().includes(busquedaProducto.toLowerCase()));
  }, [busquedaProducto]);

  const productoSeleccionado = productosDisponibles.find(p => p.id === formProductoId) as {id: number; nombre: string; precio_chico: string; imagen_url: string | null} | undefined;

  const validarCreacion = (): string | null => {
    if (!formTipo) return 'Selecciona un tipo de promoción';
    if (!formProductoId) return 'Selecciona un producto';
    if (formTipo === 'relampago') {
      if (!formDescuento || Number(formDescuento) < 1 || Number(formDescuento) > 90) return 'El descuento debe ser entre 1% y 90%';
      if (!formFechaInicio || !formFechaFin) return 'Define fecha de inicio y fin';
      const horas = (new Date(formFechaFin).getTime() - new Date(formFechaInicio).getTime()) / (1000 * 60 * 60);
      if (horas > 72) return 'La oferta relámpago no puede durar más de 72 horas';
      if (horas < 1) return 'La oferta debe durar al menos 1 hora';
    }
    if (formTipo === 'temporada') {
      if (!formTemporada) return 'Selecciona una temporada';
      if (!formFechaInicio || !formFechaFin) return 'Define las fechas de la temporada';
      if (formDescuento && (Number(formDescuento) < 1 || Number(formDescuento) > 90)) return 'El descuento debe ser entre 1% y 90%';
    }
    if (formTipo === 'destacado') {
      if (!formBadge) return 'Selecciona un tipo de badge';
      if (formDescuento && (Number(formDescuento) < 1 || Number(formDescuento) > 90)) return 'El descuento debe ser entre 1% y 90%';
      if (stats.destacados >= 6) return 'Ya hay 6 productos destacados (máximo). Retira uno primero.';
    }
    if (formTipo === 'banner') {
      if (!formTituloBanner) return 'Escribe un título para el banner';
      if (!formFechaInicio || !formFechaFin) return 'Define las fechas del banner';
      if (formDescuentoBanner && (Number(formDescuentoBanner) < 1 || Number(formDescuentoBanner) > 90)) return 'El descuento debe ser entre 1% y 90%';
      if (formCodigoDescuento && formCodigoDescuento.length < 5) return 'El código debe tener al menos 5 caracteres';
      if (formCodigoDescuento && !formDescuentoBanner) return 'Si defines un código, indica el porcentaje de descuento';
      if (stats.banner >= 1) return 'Ya hay un banner activo. Desactívalo o elimínalo primero.';
    }
    return null;
  };

  const crearPromocion = async () => {
    const error = validarCreacion();
    if (error) { mostrarToast(error, 'error'); return; }
    const producto = productosDisponibles.find(p => p.id === formProductoId);
    if (!producto) { mostrarToast('Selecciona un producto', 'error'); return; }
    const body: Record<string, string | number | null> = {
      tipo: formTipo, producto_id: producto.id, estado: 'activa',
    };
    if (formTipo === 'relampago') {
      const d = Number(formDescuento);
      body.descuento_porcentaje = d;
      body.precio_original = parseFloat(producto.precio_chico);
      body.precio_oferta = Math.round(parseFloat(producto.precio_chico) * (1 - d / 100));
      body.fecha_inicio = new Date(formFechaInicio).toISOString();
      body.fecha_fin = new Date(formFechaFin).toISOString();
    }
    if (formTipo === 'temporada') {
      body.nombre_temporada = formTemporada;
      body.fecha_inicio = `${formFechaInicio}T06:00:00.000Z`;
      body.fecha_fin = `${formFechaFin}T23:59:59.000Z`;
      if (formDescuento && Number(formDescuento) >= 1) {
        body.descuento_porcentaje = Number(formDescuento);
        body.precio_original = parseFloat(producto.precio_chico);
        body.precio_oferta = Math.round(parseFloat(producto.precio_chico) * (1 - Number(formDescuento) / 100));
      }
    }
    if (formTipo === 'destacado') {
      body.badge_destacado = formBadge as string;
      if (formDescuento && Number(formDescuento) >= 1) {
        body.descuento_porcentaje = Number(formDescuento);
        body.precio_original = parseFloat(producto.precio_chico);
        body.precio_oferta = Math.round(parseFloat(producto.precio_chico) * (1 - Number(formDescuento) / 100));
      }
    }
    if (formTipo === 'banner') {
      body.titulo_banner = formTituloBanner; body.subtitulo_banner = formSubtituloBanner;
      body.descripcion_banner = formDescripcionBanner; body.codigo_descuento = formCodigoDescuento || null;
      if (formDescuentoBanner) body.descuento_porcentaje = Number(formDescuentoBanner);
      body.fecha_inicio = `${formFechaInicio}T06:00:00.000Z`;
      body.fecha_fin = `${formFechaFin}T23:59:59.000Z`;
    }
    try {
      const res = await fetch(`${API_URL}/api/promociones`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (data.success) { mostrarToast('Promoción creada', 'exito'); }
      else mostrarToast(data.message || 'Error al crear', 'error');
    } catch { mostrarToast('Error de conexión', 'error'); }
    resetForm(); setModalCrear(false); cargarPromociones();
  };

  const toggleEstado = async (id: number) => {
    const promo = promociones.find(p => p.id === id);
    if (!promo) return;
    try {
      const res = await fetch(`${API_URL}/api/promociones/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` },
        body: JSON.stringify({ estado: promo.estado === 'activa' ? 'pausada' : 'activa' })
      });
      const data = await res.json();
      if (data.success) { mostrarToast('Estado actualizado', 'exito'); cargarPromociones(); }
      else mostrarToast(data.message || 'Error', 'error');
    } catch { mostrarToast('Error de conexión', 'error'); }
  };

  const abrirEdicion = (promo: Promocion) => {
    setEditandoPromo(promo);
    setEditDescuento(promo.descuento_porcentaje ? String(promo.descuento_porcentaje) : '');
    setEditFechaInicio(promo.fecha_inicio ? promo.fecha_inicio.slice(0, 10) : '');
    setEditFechaFin(promo.fecha_fin ? promo.fecha_fin.slice(0, 10) : '');
    setEditTemporada(promo.nombre_temporada || '');
    setEditBadge(promo.badge_destacado || '');
    setEditTituloBanner(promo.titulo_banner || '');
    setEditSubtituloBanner(promo.subtitulo_banner || '');
    setEditDescripcionBanner(promo.descripcion_banner || '');
    setEditCodigoDescuento(promo.codigo_descuento || '');
  };

  const guardarEdicion = async () => {
    if (!editandoPromo) return;
    const body: Record<string, string | number | null> = {};
    if (editDescuento && Number(editDescuento) >= 1) body.descuento_porcentaje = Number(editDescuento);
    if (editandoPromo.tipo === 'relampago') {
      if (editFechaInicio) body.fecha_inicio = new Date(editFechaInicio).toISOString();
      if (editFechaFin) body.fecha_fin = new Date(editFechaFin).toISOString();
    } else if (editandoPromo.tipo === 'temporada' || editandoPromo.tipo === 'banner') {
      if (editFechaInicio) body.fecha_inicio = `${editFechaInicio}T06:00:00.000Z`;
      if (editFechaFin) body.fecha_fin = `${editFechaFin}T23:59:59.000Z`;
    }
    if (editandoPromo.tipo === 'temporada' && editTemporada) body.nombre_temporada = editTemporada;
    if (editandoPromo.tipo === 'destacado' && editBadge) body.badge_destacado = editBadge;
    if (editandoPromo.tipo === 'banner') {
      body.titulo_banner = editTituloBanner;
      body.subtitulo_banner = editSubtituloBanner;
      body.descripcion_banner = editDescripcionBanner;
      body.codigo_descuento = editCodigoDescuento || null;
    }
    try {
      const res = await fetch(`${API_URL}/api/promociones/${editandoPromo.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (data.success) { mostrarToast('Promoción actualizada', 'exito'); cargarPromociones(); }
      else mostrarToast(data.message || 'Error', 'error');
    } catch { mostrarToast('Error de conexión', 'error'); }
    setEditandoPromo(null);
  };

  const eliminarPromocion = async () => {
    if (!modalEliminar) return;
    try {
      const res = await fetch(`${API_URL}/api/promociones/${modalEliminar.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` }
      });
      const data = await res.json();
      if (data.success) { mostrarToast('Promoción eliminada', 'exito'); cargarPromociones(); }
      else mostrarToast(data.message || 'Error', 'error');
    } catch { mostrarToast('Error de conexión', 'error'); }
    setModalEliminar(null);
  };

  const getTipoConfig = (tipo: TipoPromocion) => TIPOS_PROMO.find(t => t.value === tipo)!;
  const formatFecha = (f: string | null | undefined) => { if (!f) return 'Sin definir'; const d = new Date(f); return isNaN(d.getTime()) ? 'Sin definir' : d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }); };
  const formatFechaHora = (f: string | null | undefined) => { if (!f) return 'Sin definir'; const d = new Date(f); return isNaN(d.getTime()) ? 'Sin definir' : d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); };
  const diasRestantesNuevo = (exp: string) => Math.max(0, Math.ceil((new Date(exp).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
  const tiempoRestanteRelampago = (fin: string) => {
    const diff = new Date(fin).getTime() - Date.now();
    if (diff <= 0) return 'Vencida';
    return `${Math.floor(diff / (1000 * 60 * 60))}h ${Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))}m restantes`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Gestión de Promociones</h2>
          <p className="text-sm text-gray-500 mt-1">Administra ofertas, novedades, productos de temporada y destacados</p>
        </div>
        <button onClick={() => { resetForm(); setModalCrear(true); }}
          className="flex items-center gap-2 bg-pier-verde text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-pier-verde-oscuro transition-colors">
          <Plus size={18} /> Nueva promoción
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {TIPOS_PROMO.map(tipo => {
          const count = stats[tipo.value === 'nuevo' ? 'nuevos' : tipo.value === 'relampago' ? 'relampago' : tipo.value === 'temporada' ? 'temporada' : tipo.value === 'destacado' ? 'destacados' : 'banner'];
          const limite = tipo.value === 'destacado' ? '/6' : tipo.value === 'banner' ? '/1' : '';
          return (
            <button key={tipo.value} onClick={() => setFiltroTipo(filtroTipo === tipo.value ? 'todos' : tipo.value)}
              className={`bg-white rounded-xl p-3 border shadow-sm text-left transition-all ${filtroTipo === tipo.value ? 'border-pier-verde ring-1 ring-pier-verde' : 'border-gray-100 hover:border-gray-200'}`}>
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 ${tipo.bgColor} rounded-lg flex items-center justify-center`}>
                  <tipo.icon size={16} className="text-white" />
                </div>
                <div>
                  <p className="text-lg font-bold text-gray-800">{count}{limite}</p>
                  <p className="text-[10px] text-gray-500">{tipo.label}</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder="Buscar por producto..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde" />
        </div>
        <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)}
          className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-pier-verde cursor-pointer">
          <option value="todos">Todos los tipos</option>
          {TIPOS_PROMO.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>

      {/* Lista */}
      <div className="space-y-3">
        {promosFiltradas.length === 0 ? (
          <div className="bg-white rounded-xl py-16 text-center border border-gray-100">
            <Tag size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-500">No hay promociones</h3>
            <p className="text-sm text-gray-400 mt-1">Crea una nueva promoción para empezar</p>
          </div>
        ) : promosFiltradas.map(promo => {
          const tipoConfig = getTipoConfig(promo.tipo);
          const isExp = expandido === promo.id;
          return (
            <div key={promo.id} className={`bg-white rounded-xl border shadow-sm overflow-hidden ${promo.estado === 'pausada' ? 'border-gray-200 opacity-60' : 'border-gray-100'}`}>
              <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50" onClick={() => setExpandido(isExp ? null : promo.id)}>
                <div className="flex items-center gap-3">
                  <img src={promo.producto_imagen || "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=100"} alt="" className="w-12 h-12 rounded-lg object-cover" />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-gray-800">{promo.producto_nombre}</p>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${tipoConfig.color}`}>{tipoConfig.label}</span>
                      {promo.estado === 'pausada' && <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 font-semibold">Pausada</span>}
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {promo.tipo === 'nuevo' && promo.fecha_expiracion_nuevo && `${diasRestantesNuevo(promo.fecha_expiracion_nuevo)} días restantes`}
                      {promo.tipo === 'relampago' && promo.fecha_fin && tiempoRestanteRelampago(promo.fecha_fin)}
                      {promo.tipo === 'temporada' && promo.nombre_temporada}
                      {promo.tipo === 'destacado' && promo.badge_destacado && BADGES_DESTACADO.find(b => b.value === promo.badge_destacado)?.label}
                      {promo.tipo === 'banner' && promo.titulo_banner}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {promo.descuento_porcentaje && <span className="text-sm font-bold text-red-500">-{promo.descuento_porcentaje}%</span>}
                  {isExp ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                </div>
              </div>
              {isExp && (
                <div className="border-t border-gray-100 p-4 bg-gray-50/50 space-y-3">
                  {/* Info específica del tipo */}
                  {promo.tipo === 'nuevo' && promo.fecha_expiracion_nuevo && (
                    <div className="flex items-start gap-2 p-3 bg-purple-50 rounded-xl">
                      <Info size={16} className="text-purple-500 mt-0.5 flex-shrink-0" />
                      <div className="text-sm text-purple-700">
                        <p className="font-semibold">Badge "Nuevo" activo</p>
                        <p>Se retirará automáticamente el {formatFecha(promo.fecha_expiracion_nuevo)} ({diasRestantesNuevo(promo.fecha_expiracion_nuevo)} días restantes)</p>
                      </div>
                    </div>
                  )}
                  {promo.tipo === 'temporada' && promo.nombre_temporada && (
                    <div className="p-3 bg-orange-50 rounded-xl">
                      <p className="text-sm font-semibold text-orange-700">{promo.nombre_temporada}</p>
                    </div>
                  )}
                  {promo.tipo === 'destacado' && promo.badge_destacado && (
                    <div className="flex items-center gap-2">
                      <span className={`${BADGES_DESTACADO.find(b => b.value === promo.badge_destacado)?.color} text-white text-xs font-bold px-3 py-1.5 rounded-full`}>
                        {BADGES_DESTACADO.find(b => b.value === promo.badge_destacado)?.label}
                      </span>
                      <span className="text-xs text-gray-500">Sin fecha de expiración</span>
                    </div>
                  )}

                  {/* Precios con descuento (formato unificado) */}
                  {promo.descuento_porcentaje && promo.precio_chico && (
                    <div className={`grid ${promo.precio_grande ? 'grid-cols-2' : 'grid-cols-1'} gap-3`}>
                      <div className="p-3 bg-white rounded-lg border border-gray-100">
                        <p className="text-xs text-gray-500">{promo.precio_grande ? 'Precio Chico' : 'Precio original'}</p>
                        <p className="font-bold text-gray-400 line-through">${parseFloat(String(promo.precio_chico)).toLocaleString('es-MX')}</p>
                        <p className="text-xs text-gray-500 mt-1">Precio oferta</p>
                        <p className="font-bold text-red-500">${Math.round(parseFloat(String(promo.precio_chico)) * (1 - promo.descuento_porcentaje / 100)).toLocaleString('es-MX')}</p>
                      </div>
                      {promo.precio_grande && (
                        <div className="p-3 bg-white rounded-lg border border-gray-100">
                          <p className="text-xs text-gray-500">Precio Grande</p>
                          <p className="font-bold text-gray-400 line-through">${parseFloat(String(promo.precio_grande)).toLocaleString('es-MX')}</p>
                          <p className="text-xs text-gray-500 mt-1">Precio oferta</p>
                          <p className="font-bold text-red-500">${Math.round(parseFloat(String(promo.precio_grande)) * (1 - promo.descuento_porcentaje / 100)).toLocaleString('es-MX')}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Fechas (relampago, temporada, banner) */}
                  {(promo.fecha_inicio || promo.fecha_fin) && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 bg-white rounded-lg border border-gray-100">
                        <p className="text-xs text-gray-500">Inicio</p>
                        <p className="text-sm font-medium">{formatFechaHora(promo.fecha_inicio)}</p>
                      </div>
                      <div className="p-3 bg-white rounded-lg border border-gray-100">
                        <p className="text-xs text-gray-500">Fin</p>
                        <p className="text-sm font-medium">{formatFechaHora(promo.fecha_fin)}</p>
                      </div>
                    </div>
                  )}
                  {promo.tipo === 'banner' && (
                    <div className="p-4 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro rounded-xl text-white">
                      <p className="font-bold text-lg">{promo.titulo_banner}</p>
                      {promo.subtitulo_banner && <p className="text-pier-dorado font-semibold">{promo.subtitulo_banner}</p>}
                      {promo.descuento_porcentaje_banner && (
                        <p className="text-white text-2xl font-bold mt-1">{promo.descuento_porcentaje_banner}% OFF</p>
                      )}
                      {promo.descripcion_banner && <p className="text-white/80 text-sm mt-1">{promo.descripcion_banner}</p>}
                      {promo.codigo_descuento && (
                        <div className="inline-flex items-center gap-2 bg-white/20 px-3 py-1.5 rounded-full mt-2">
                          <Gift size={14} /> <span className="font-mono font-bold">{promo.codigo_descuento}</span>
                          {promo.descuento_porcentaje_banner && <span className="text-xs text-white/70">= {promo.descuento_porcentaje_banner}% desc.</span>}
                        </div>
                      )}
                      <p className="text-white/60 text-xs mt-2">{formatFecha(promo.fecha_inicio)} — {formatFecha(promo.fecha_fin)}</p>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                    <p className="text-xs text-gray-400">
                      Creada: {formatFecha(promo.created_at)}
                      {promo.estado === 'vencida' && <span className="ml-2 text-red-500 font-semibold">Vencida</span>}
                    </p>
                    <div className="flex items-center gap-2">
                      {promo.estado !== 'vencida' && (
                        <>
                          <button onClick={(e) => { e.stopPropagation(); abrirEdicion(promo); }}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors">
                            <Edit3 size={13} /> Editar
                          </button>
                          <button onClick={(e) => { e.stopPropagation(); toggleEstado(promo.id); }}
                            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                              promo.estado === 'activa' ? 'text-yellow-700 bg-yellow-50 hover:bg-yellow-100' : 'text-green-700 bg-green-50 hover:bg-green-100'
                            }`}>
                            {promo.estado === 'activa' ? <><EyeOff size={13} /> Pausar</> : <><Eye size={13} /> Activar</>}
                          </button>
                        </>
                      )}
                      <button onClick={(e) => { e.stopPropagation(); setModalEliminar(promo); }}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors">
                        <Trash2 size={13} /> Eliminar
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* MODAL CREAR */}
      {modalCrear && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm anim-velo" onClick={() => setModalCrear(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col anim-pop">
            <div className="flex items-center justify-between p-6 pb-4 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-800">Nueva Promoción</h3>
              <button onClick={() => setModalCrear(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 space-y-5">
              {/* Tipo */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Tipo de promoción</label>
                <div className="grid grid-cols-1 gap-2">
                  {TIPOS_PROMO.map(tipo => (
                    <button key={tipo.value} onClick={() => setFormTipo(tipo.value)}
                      className={`flex items-start gap-3 p-3 rounded-xl border text-left transition-all ${
                        formTipo === tipo.value ? `${tipo.color} border-current` : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}>
                      <div className={`w-8 h-8 ${tipo.bgColor} rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5`}>
                        <tipo.icon size={16} className="text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{tipo.label}</p>
                        <p className="text-xs text-gray-500">{tipo.descripcion}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              {/* Producto */}
              {formTipo && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Producto</label>
                  <input type="text" placeholder="Buscar producto..." value={busquedaProducto}
                    onChange={(e) => setBusquedaProducto(e.target.value)}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde mb-2" />
                  <div className="max-h-40 overflow-y-auto space-y-1 border border-gray-100 rounded-xl p-2">
                    {productosFiltrados.map(p => (
                      <button key={p.id} onClick={() => setFormProductoId(p.id)}
                        className={`flex items-center gap-3 w-full p-2 rounded-lg text-left transition-colors ${
                          formProductoId === p.id ? 'bg-pier-verde/10 border border-pier-verde/30' : 'hover:bg-gray-50'
                        }`}>
                        <img src={p.imagen_url || 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=100'} alt="" className="w-10 h-10 rounded-lg object-cover" />
                        <div><p className="text-sm font-medium text-gray-800">{p.nombre}</p><p className="text-xs text-gray-400">${parseFloat(p.precio_chico).toLocaleString('es-MX')}</p></div>
                        {formProductoId === p.id && <Check size={16} className="ml-auto text-pier-verde" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {/* Campos específicos */}
              {formTipo && formProductoId && (
                <>
                  {formTipo === 'nuevo' && (
                    <div className="p-4 bg-purple-50 rounded-xl border border-purple-100">
                      <div className="flex items-start gap-2">
                        <Info size={18} className="text-purple-500 mt-0.5 flex-shrink-0" />
                        <div className="text-sm text-purple-700">
                          <p className="font-semibold mb-1">Información importante</p>
                          <p>El badge "Nuevo" se mostrará por <span className="font-bold">14 días</span> a partir de ahora y se retirará automáticamente.</p>
                          <p className="mt-1">Puedes pausarlo o eliminarlo antes si lo necesitas.</p>
                        </div>
                      </div>
                    </div>
                  )}
                  {formTipo === 'relampago' && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">Descuento (%)</label>
                        <input type="number" min="1" max="90" value={formDescuento} onChange={(e) => setFormDescuento(e.target.value)}
                          placeholder="Ej: 25" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" />
                        {productoSeleccionado && formDescuento && (
                          <p className="text-xs text-gray-500 mt-1">
                            Precio final: <span className="font-bold text-red-500">${Math.round(parseFloat(productoSeleccionado.precio_chico) * (1 - Number(formDescuento) / 100))}</span>
                            {" "}<span className="line-through text-gray-400">${parseFloat(productoSeleccionado.precio_chico).toLocaleString("es-MX")}</span>
                          </p>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div><label className="block text-xs font-semibold text-gray-700 mb-1.5">Inicio</label>
                          <input type="datetime-local" value={formFechaInicio} onChange={(e) => setFormFechaInicio(e.target.value)}
                            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" /></div>
                        <div><label className="block text-xs font-semibold text-gray-700 mb-1.5">Fin (máx. 72h)</label>
                          <input type="datetime-local" value={formFechaFin} onChange={(e) => setFormFechaFin(e.target.value)}
                            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" /></div>
                      </div>
                      <div className="p-3 bg-red-50 rounded-xl border border-red-100">
                        <p className="text-xs text-red-700 flex items-center gap-1.5"><Timer size={14} /> La oferta se desactivará automáticamente al vencer. Duración máxima: 72 horas.</p>
                      </div>
                    </div>
                  )}
                  {formTipo === 'temporada' && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-2">Temporada</label>
                        <div className="flex flex-wrap gap-2">
                          {temporadasConAnio.map(t => (
                            <button key={t} onClick={() => setFormTemporada(t)}
                              className={`px-3 py-1.5 text-xs rounded-lg border transition-all ${
                                formTemporada === t ? 'bg-orange-50 border-orange-300 text-orange-700 font-semibold' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                              }`}>{t}</button>
                          ))}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div><label className="block text-xs font-semibold text-gray-700 mb-1.5">Inicio</label>
                          <input type="date" value={formFechaInicio} onChange={(e) => setFormFechaInicio(e.target.value)}
                            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" /></div>
                        <div><label className="block text-xs font-semibold text-gray-700 mb-1.5">Fin</label>
                          <input type="date" value={formFechaFin} onChange={(e) => setFormFechaFin(e.target.value)}
                            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" /></div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">Descuento (%) <span className="text-gray-400 font-normal">— opcional</span></label>
                        <input type="number" min="1" max="90" value={formDescuento} onChange={(e) => setFormDescuento(e.target.value)}
                          placeholder="Ej: 15" className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" />
                        {productoSeleccionado && formDescuento && (
                          <p className="text-xs text-green-600 mt-1">
                            Precio final: <span className="font-bold text-red-500">${Math.round(parseFloat(productoSeleccionado.precio_chico) * (1 - Number(formDescuento) / 100))}</span>
                            <span className="text-gray-400 line-through ml-2">${productoSeleccionado.precio_chico}</span>
                          </p>
                        )}
                      </div>
                      <div className="p-3 bg-orange-50 rounded-xl border border-orange-100">
                        <p className="text-xs text-orange-700">El badge "Temporada" se retirará automáticamente al finalizar las fechas.</p>
                      </div>
                    </div>
                  )}
                  {formTipo === 'destacado' && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-2">Tipo de badge</label>
                        <div className="grid grid-cols-2 gap-2">
                          {BADGES_DESTACADO.map(b => (
                            <button key={b.value} onClick={() => setFormBadge(b.value)}
                              className={`flex items-center gap-2 p-3 rounded-xl border transition-all ${
                                formBadge === b.value ? 'bg-amber-50 border-amber-300' : 'border-gray-200 hover:bg-gray-50'
                              }`}>
                              <span className={`${b.color} text-white text-xs font-bold px-2 py-1 rounded-full`}>{b.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                      {stats.destacados >= 5 && (
                        <div className="p-3 bg-amber-50 rounded-xl border border-amber-100">
                          <p className="text-xs text-amber-700 font-medium">{stats.destacados}/6 productos destacados. {stats.destacados >= 6 ? 'Retira uno primero.' : '1 espacio disponible.'}</p>
                        </div>
                      )}
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">Descuento (%) <span className="text-gray-400 font-normal">— opcional</span></label>
                        <input type="number" min="1" max="90" value={formDescuento} onChange={(e) => setFormDescuento(e.target.value)}
                          placeholder="Ej: 10" className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" />
                        {productoSeleccionado && formDescuento && (
                          <p className="text-xs text-green-600 mt-1">
                            Precio final: <span className="font-bold text-red-500">${Math.round(parseFloat(productoSeleccionado.precio_chico) * (1 - Number(formDescuento) / 100))}</span>
                            <span className="text-gray-400 line-through ml-2">${productoSeleccionado.precio_chico}</span>
                          </p>
                        )}
                      </div>
                      <div className="p-3 bg-blue-50 rounded-xl border border-blue-100">
                        <p className="text-xs text-blue-700">Sin fecha de expiración. Se muestra hasta que lo retires manualmente.</p>
                      </div>
                    </div>
                  )}
                  {formTipo === 'banner' && (
                    <div className="space-y-3">
                      <div><label className="block text-xs font-semibold text-gray-700 mb-1.5">Título <span className="text-red-500">*</span></label>
                        <input type="text" value={formTituloBanner} onChange={(e) => setFormTituloBanner(e.target.value)}
                          placeholder="Ej: Semana del Tres Leches" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" /></div>
                      <div className="grid grid-cols-2 gap-3">
                        <div><label className="block text-xs font-semibold text-gray-700 mb-1.5">Subtítulo</label>
                          <input type="text" value={formSubtituloBanner} onChange={(e) => setFormSubtituloBanner(e.target.value)}
                            placeholder="Ej: ¡No te lo pierdas!" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" /></div>
                        <div><label className="block text-xs font-semibold text-gray-700 mb-1.5">Descuento (%)</label>
                          <input type="number" min="1" max="90" value={formDescuentoBanner} onChange={(e) => setFormDescuentoBanner(e.target.value)}
                            placeholder="Ej: 20" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" />
                          {formDescuentoBanner && <p className="text-xs text-green-600 mt-1 font-medium">{formDescuentoBanner}% de descuento se aplicará con el código</p>}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1.5">Código de descuento</label>
                          <div className="flex gap-2">
                            <div className="relative flex-1">
                              <input type="text" value={formCodigoDescuento} maxLength={20} minLength={5}
                                onChange={(e) => setFormCodigoDescuento(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
                                placeholder="Ej: TRESLECHES20"
                                className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none font-mono tracking-wider ${
                                  formCodigoDescuento && formCodigoDescuento.length < 5
                                    ? 'border-red-300 focus:border-red-500'
                                    : 'border-gray-200 focus:border-pier-verde'
                                }`} />
                            </div>
                            <button type="button" onClick={() => setFormCodigoDescuento(generarCodigoAleatorio())}
                              className="px-3 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl text-xs font-medium transition-colors whitespace-nowrap" title="Generar código aleatorio">
                              <Zap size={14} />
                            </button>
                          </div>
                          <div className="flex items-center justify-between mt-1">
                            <p className="text-[10px] text-gray-400">Solo letras, números y guiones · 5 a 20 caracteres</p>
                            {formCodigoDescuento && (
                              <p className={`text-[10px] font-medium ${formCodigoDescuento.length < 5 ? 'text-red-500' : 'text-green-600'}`}>
                                {formCodigoDescuento.length}/20
                              </p>
                            )}
                          </div>
                        </div>
                        <div><label className="block text-xs font-semibold text-gray-700 mb-1.5">Descripción</label>
                          <input type="text" value={formDescripcionBanner} onChange={(e) => setFormDescripcionBanner(e.target.value)}
                            placeholder="Ej: En todos los pasteles" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" /></div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div><label className="block text-xs font-semibold text-gray-700 mb-1.5">Desde</label>
                          <input type="date" value={formFechaInicio} onChange={(e) => setFormFechaInicio(e.target.value)}
                            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" /></div>
                        <div><label className="block text-xs font-semibold text-gray-700 mb-1.5">Hasta</label>
                          <input type="date" value={formFechaFin} onChange={(e) => setFormFechaFin(e.target.value)}
                            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" /></div>
                      </div>
                      {stats.banner >= 1 && (
                        <div className="p-3 bg-red-50 rounded-xl border border-red-100">
                          <p className="text-xs text-red-700 font-medium">Ya hay un banner activo. Desactívalo o elimínalo primero.</p>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="flex gap-3 px-6 pb-6 pt-4 border-t border-gray-100">
              <button onClick={() => setModalCrear(false)} className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200">Cancelar</button>
              <button onClick={crearPromocion} className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-pier-verde rounded-xl hover:bg-pier-verde-oscuro transition-colors">
                <Plus size={16} /> Crear promoción
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDITAR */}
      {editandoPromo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm anim-velo" onClick={() => setEditandoPromo(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[80vh] overflow-y-auto anim-pop">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-800">Editar Promoción — {editandoPromo.producto_nombre}</h3>
              <button onClick={() => setEditandoPromo(null)} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg"><X size={18} /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              {/* Descuento */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Descuento (%) {editandoPromo.tipo === 'relampago' ? <span className="text-red-500">*</span> : <span className="text-gray-400 font-normal">— opcional</span>}
                </label>
                <input type="number" min="1" max="90" value={editDescuento} onChange={(e) => setEditDescuento(e.target.value)}
                  placeholder="Ej: 15" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" />
              </div>

              {/* Fechas (relampago, temporada, banner) */}
              {(editandoPromo.tipo === 'relampago' || editandoPromo.tipo === 'temporada' || editandoPromo.tipo === 'banner') && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">Inicio</label>
                    <input type="date" value={editFechaInicio} onChange={(e) => setEditFechaInicio(e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">Fin</label>
                    <input type="date" value={editFechaFin} onChange={(e) => setEditFechaFin(e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" />
                  </div>
                </div>
              )}

              {/* Temporada */}
              {editandoPromo.tipo === 'temporada' && (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-2">Temporada</label>
                  <div className="flex flex-wrap gap-2">
                    {temporadasConAnio.map(t => (
                      <button key={t} onClick={() => setEditTemporada(t)}
                        className={`px-3 py-1.5 text-xs rounded-lg border transition-all ${editTemporada === t ? 'bg-orange-50 border-orange-300 text-orange-700 font-semibold' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>{t}</button>
                    ))}
                  </div>
                </div>
              )}

              {/* Destacado */}
              {editandoPromo.tipo === 'destacado' && (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-2">Badge</label>
                  <div className="grid grid-cols-2 gap-2">
                    {BADGES_DESTACADO.map(b => (
                      <button key={b.value} onClick={() => setEditBadge(b.value)}
                        className={`flex items-center gap-2 p-3 rounded-xl border transition-all ${editBadge === b.value ? 'bg-amber-50 border-amber-300' : 'border-gray-200 hover:bg-gray-50'}`}>
                        <span className={`${b.color} text-white text-xs font-bold px-2 py-1 rounded-full`}>{b.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Banner */}
              {editandoPromo.tipo === 'banner' && (
                <div className="space-y-3">
                  <div><label className="block text-xs font-semibold text-gray-700 mb-1.5">Título</label>
                    <input type="text" value={editTituloBanner} onChange={(e) => setEditTituloBanner(e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" /></div>
                  <div><label className="block text-xs font-semibold text-gray-700 mb-1.5">Subtítulo</label>
                    <input type="text" value={editSubtituloBanner} onChange={(e) => setEditSubtituloBanner(e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" /></div>
                  <div><label className="block text-xs font-semibold text-gray-700 mb-1.5">Descripción</label>
                    <textarea value={editDescripcionBanner} onChange={(e) => setEditDescripcionBanner(e.target.value)} rows={2}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde resize-none" /></div>
                  <div><label className="block text-xs font-semibold text-gray-700 mb-1.5">Código descuento</label>
                    <input type="text" value={editCodigoDescuento} onChange={(e) => setEditCodigoDescuento(e.target.value.toUpperCase())}
                      placeholder="Ej: PIER20" className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde font-mono" /></div>
                </div>
              )}
            </div>
            <div className="flex gap-3 px-6 py-4 border-t border-gray-100">
              <button onClick={() => setEditandoPromo(null)} className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200">Cancelar</button>
              <button onClick={guardarEdicion} className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-pier-verde rounded-xl hover:bg-pier-verde-oscuro">
                <Save size={16} /> Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ELIMINAR */}
      {modalEliminar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm anim-velo" onClick={() => setModalEliminar(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 anim-pop">
            <h3 className="text-lg font-bold text-gray-800 mb-2">Eliminar promoción</h3>
            <p className="text-sm text-gray-500 mb-1">¿Eliminar la promoción de <span className="font-bold">{modalEliminar.producto_nombre}</span>?</p>
            <p className="text-xs text-gray-400 mb-4">Tipo: {getTipoConfig(modalEliminar.tipo).label}</p>
            <div className="p-3 bg-red-50 rounded-xl border border-red-100 mb-4">
              <p className="text-xs text-red-700">Esta promoción dejará de ser visible para los clientes inmediatamente.</p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setModalEliminar(null)} className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200">Cancelar</button>
              <button onClick={eliminarPromocion} className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-red-500 rounded-xl hover:bg-red-600">Eliminar</button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${
            toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertTriangle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.mensaje}</p>
            <button onClick={() => setToast(null)} className="ml-2 text-gray-400 hover:text-gray-600"><X size={14} /></button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionPromociones;