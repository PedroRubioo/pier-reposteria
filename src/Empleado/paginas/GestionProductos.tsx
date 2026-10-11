import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus, Search, Edit3, Trash2, X, Eye, EyeOff, AlertTriangle, Check,
  Image as ImageIcon, Package, Star, DollarSign, Tag,
  ChevronLeft, ChevronRight, Sparkles, Zap, Leaf, TrendingUp, Megaphone, Info
} from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// ============================================
// TIPOS
// ============================================
interface Producto {
  id: number;
  nombre: string;
  descripcion: string;
  categoria_id: number;
  categoria: string;
  precio_chico: number;
  precio_grande: number | null;
  imagen_url: string;
  sabor: string;
  tamano: string;
  tipo: string;
  popular: boolean;
  activo: boolean;
  es_nuevo: boolean;
  fecha_nuevo_expira: string | null;
  created_at: string;
  updated_at: string;
  rating: number;
  reviews: number;
  // Campos JSONB/numéricos que el backend devuelve y antes se leían con casts
  imagenes?: string | ImagenGaleria[];
  ingredientes?: string | string[];
  stock_online?: number;
}

interface PromoActiva {
  tipo: 'nuevo' | 'relampago' | 'temporada' | 'destacado' | 'banner';
  label: string;
  detalle: string;
}

interface ImagenGaleria {
  url: string;
  public_id: string;
}

interface FormProducto {
  nombre: string;
  descripcion: string;
  categoria_id: number;
  precio_chico: number;
  precio_grande: number | null;
  imagen_url: string;
  imagenes: ImagenGaleria[];
  ingredientes: string[];
  sabor: string;
  tamano: string;
  tipo: string;
  popular: boolean;
  activo: boolean;
  marcar_nuevo: boolean;
  stock_online: number;
}

// ============================================
// OPCIONES
// ============================================
const CATEGORIAS = [
  { id: 1, nombre: 'Pasteles' },
  { id: 2, nombre: 'Cheesecakes' },
  { id: 3, nombre: 'Pays' },
  { id: 4, nombre: 'Postres' },
  { id: 5, nombre: 'Cafetería' },
];
interface OpcionCategoria {
  id: number;
  nombre: string;
}



const PROMO_ICON: Record<string, typeof Sparkles> = {
  nuevo: Sparkles, relampago: Zap, temporada: Leaf, destacado: TrendingUp, banner: Megaphone,
};
const PROMO_COLOR: Record<string, string> = {
  nuevo: 'bg-purple-50 text-purple-700', relampago: 'bg-red-50 text-red-600',
  temporada: 'bg-orange-50 text-orange-700', destacado: 'bg-amber-50 text-amber-700', banner: 'bg-green-50 text-green-700',
};

// ============================================
// DATOS MOCK
// ============================================

const formVacio: FormProducto = {
  nombre: '', descripcion: '', categoria_id: 0, precio_chico: 0, precio_grande: null,
  imagen_url: '', imagenes: [], ingredientes: [], sabor: '', tamano: '', tipo: '', popular: false, activo: true, marcar_nuevo: true,
  stock_online: 0,
};

const PRODUCTOS_POR_PAGINA = 10;

// ============================================
// COMPONENTE
// ============================================
const GestionProductos = () => {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categoriasAPI, setCategoriasAPI] = useState<{id:number;nombre:string}[]>([]);
  const [promosPorProducto, setPromosPorProducto] = useState<Record<number, PromoActiva[]>>({});

  // Opciones dinámicas por categoría
  const [tiposCategoria, setTiposCategoria] = useState<OpcionCategoria[]>([]);
  const [saboresCategoria, setSaboresCategoria] = useState<OpcionCategoria[]>([]);
  const [cargandoOpciones, setCargandoOpciones] = useState(false);
  const [modalAgregarOpcion, setModalAgregarOpcion] = useState<{ tipo: 'tipo' | 'sabor'; editando?: OpcionCategoria } | null>(null);
  const [nombreNuevaOpcion, setNombreNuevaOpcion] = useState('');
  const [inputIngrediente, setInputIngrediente] = useState('');

  const getToken = () => localStorage.getItem('pierreposteria_token');
  const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

  // Cargar opciones cuando cambia la categoría del form
  const cargarOpcionesCategoria = useCallback(async (categoriaId: number) => {
    if (!categoriaId) { setTiposCategoria([]); setSaboresCategoria([]); return; }
    setCargandoOpciones(true);
    try {
      const res = await fetch(`${API_URL}/api/categoria-opciones/${categoriaId}`);
      const data = await res.json();
      if (data.success) { setTiposCategoria(data.tipos); setSaboresCategoria(data.sabores); }
    } catch { console.error('Error cargando opciones'); }
    finally { setCargandoOpciones(false); }
  }, []);

  const agregarOpcion = async () => {
    if (!modalAgregarOpcion || !nombreNuevaOpcion.trim() || !form.categoria_id) return;
    try {
      if (modalAgregarOpcion.editando) {
        const res = await fetch(`${API_URL}/api/categoria-opciones/${modalAgregarOpcion.editando.id}`, {
          method: 'PUT', headers: authHeaders(), body: JSON.stringify({ nombre: nombreNuevaOpcion.trim() })
        });
        const data = await res.json();
        if (data.success) {
          mostrarToast('Opción actualizada', 'exito');
          cargarOpcionesCategoria(form.categoria_id);
        } else mostrarToast(data.message, 'error');
      } else {
        const res = await fetch(`${API_URL}/api/categoria-opciones`, {
          method: 'POST', headers: authHeaders(),
          body: JSON.stringify({ categoria_id: form.categoria_id, tipo_opcion: modalAgregarOpcion.tipo, nombre: nombreNuevaOpcion.trim() })
        });
        const data = await res.json();
        if (data.success) {
          mostrarToast('Opción creada', 'exito');
          cargarOpcionesCategoria(form.categoria_id);
          // Auto-seleccionar la nueva opción
          if (modalAgregarOpcion.tipo === 'tipo') setForm(p => ({ ...p, tipo: nombreNuevaOpcion.trim() }));
          else setForm(p => ({ ...p, sabor: nombreNuevaOpcion.trim() }));
        } else mostrarToast(data.message, 'error');
      }
    } catch { mostrarToast('Error de conexión', 'error'); }
    setModalAgregarOpcion(null); setNombreNuevaOpcion('');
  };

  const eliminarOpcion = async (id: number, tipo: 'tipo' | 'sabor') => {
    try {
      const res = await fetch(`${API_URL}/api/categoria-opciones/${id}`, { method: 'DELETE', headers: authHeaders() });
      const data = await res.json();
      if (data.success) {
        mostrarToast('Opción eliminada', 'exito');
        cargarOpcionesCategoria(form.categoria_id);
        // Limpiar selección si era la eliminada
        if (tipo === 'tipo') {
          const eliminada = tiposCategoria.find(t => t.id === id);
          if (eliminada && form.tipo === eliminada.nombre) setForm(p => ({ ...p, tipo: '' }));
        } else {
          const eliminada = saboresCategoria.find(s => s.id === id);
          if (eliminada && form.sabor === eliminada.nombre) setForm(p => ({ ...p, sabor: '' }));
        }
      } else mostrarToast(data.message, 'error');
    } catch { mostrarToast('Error de conexión', 'error'); }
  };

  const [subiendoImagen, setSubiendoImagen] = useState(false);
  const [subiendoGaleria, setSubiendoGaleria] = useState(false);

  const subirImagen = async (file: File): Promise<string | null> => {
    setSubiendoImagen(true);
    try {
      const formData = new FormData();
      formData.append('imagen', file);
      formData.append('tipo', 'producto');
      const res = await fetch(`${API_URL}/api/upload/imagen`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${getToken()}` },
        body: formData
      });
      const data = await res.json();
      if (data.success) return data.imagen.url;
      return null;
    } catch { return null; }
    finally { setSubiendoImagen(false); }
  };

  const subirImagenGaleria = async (file: File): Promise<ImagenGaleria | null> => {
    setSubiendoGaleria(true);
    try {
      const formData = new FormData();
      formData.append('imagen', file);
      formData.append('tipo', 'producto');
      const res = await fetch(`${API_URL}/api/upload/imagen`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${getToken()}` },
        body: formData
      });
      const data = await res.json();
      if (data.success) return { url: data.imagen.url, public_id: data.imagen.public_id };
      return null;
    } catch { return null; }
    finally { setSubiendoGaleria(false); }
  };

  const eliminarImagenGaleria = async (index: number) => {
    const img = form.imagenes[index];
    if (img.public_id) {
      try {
        await fetch(`${API_URL}/api/upload/imagen`, {
          method: 'DELETE',
          headers: authHeaders(),
          body: JSON.stringify({ public_id: img.public_id })
        });
      } catch { /* silenciar error de eliminación en Cloudinary */ }
    }
    setForm(p => ({ ...p, imagenes: p.imagenes.filter((_, i) => i !== index) }));
  };

  const cargarProductos = async () => {
    try {
      // Con token: el service worker no guarda en caché las peticiones
      // autenticadas, así el formulario siempre edita el stock real
      const lectura = { headers: { 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` } };
      const [prodRes, catRes] = await Promise.all([
        fetch(`${API_URL}/api/productos?ordenar=recientes&incluir_inactivos=true`, lectura),
        fetch(`${API_URL}/api/categorias`, lectura)
      ]);
      const prodData = await prodRes.json();
      const catData = await catRes.json();
      if (prodData.success) {
        setProductos(prodData.productos.map((p: Record<string, string | number | boolean | null>) => ({
          id: p.id, nombre: p.nombre, descripcion: p.descripcion || '',
          categoria_id: p.categoria_id || 0, categoria: p.categoria || '',
          precio_chico: parseFloat(String(p.precio_chico)), precio_grande: p.precio_grande ? parseFloat(String(p.precio_grande)) : null,
          imagen_url: p.imagen_url || '', imagenes: p.imagenes || null, sabor: p.sabor || '', tamano: p.tamano || '', tipo: p.tipo || '',
          stock_online: parseInt(String(p.stock_online || 0)),
          popular: Boolean(p.popular), activo: Boolean(p.activo), es_nuevo: Boolean(p.es_nuevo),
          fecha_nuevo_expira: p.fecha_nuevo_expira ? String(p.fecha_nuevo_expira) : null,
          created_at: String(p.created_at), updated_at: String(p.updated_at),
          rating: parseFloat(String(p.rating || 0)), reviews: parseInt(String(p.reviews || 0)),
        })));
      }
      if (catData.success) setCategoriasAPI(catData.categorias);
      // Cargar promociones activas
      const promoRes = await fetch(`${API_URL}/api/promociones/activas`, lectura);
      const promoData = await promoRes.json();
      if (promoData.success) {
        const map: Record<number, PromoActiva[]> = {};
        promoData.promociones.forEach((p: Record<string, string | number | null>) => {
          const pid = Number(p.producto_id);
          if (!pid) return;
          const entry: PromoActiva = { tipo: String(p.tipo) as PromoActiva['tipo'], label: '', detalle: '' };
          if (p.tipo === 'relampago') { entry.label = `-${p.descuento_porcentaje}%`; entry.detalle = `$${p.precio_oferta} (era $${p.precio_original})`; }
          else if (p.tipo === 'banner') { entry.label = 'Banner'; entry.detalle = String(p.titulo_banner || ''); }
          else if (p.tipo === 'temporada') { entry.label = String(p.nombre_temporada || 'Temporada'); entry.detalle = ''; }
          else if (p.tipo === 'destacado') { entry.label = String(p.badge_destacado || 'Destacado'); entry.detalle = 'Sin expiración'; }
          else if (p.tipo === 'nuevo') { entry.label = 'Nuevo'; entry.detalle = ''; }
          if (!map[pid]) map[pid] = [];
          map[pid].push(entry);
        });
        setPromosPorProducto(map);
      }
    } catch { console.error('Error cargando productos'); }
  };

  useEffect(() => { cargarProductos(); }, []);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(cargarProductos, 60000);

  const [busqueda, setBusqueda] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState<number>(0);
  const [filtroEstado, setFiltroEstado] = useState<'todos' | 'activo' | 'inactivo'>('todos');
  const [paginaActual, setPaginaActual] = useState(1);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [productoEditando, setProductoEditando] = useState<number | null>(null);
  const [form, setForm] = useState<FormProducto>(formVacio);
  const [erroresForm, setErroresForm] = useState<Partial<Record<keyof FormProducto, string>>>({});
  const [modalEliminar, setModalEliminar] = useState(false);
  const [productoEliminar, setProductoEliminar] = useState<Producto | null>(null);
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);

  const productosFiltrados = useMemo(() => {
    return productos.filter(p => {
      const matchBusqueda = p.nombre.toLowerCase().includes(busqueda.toLowerCase()) || p.descripcion.toLowerCase().includes(busqueda.toLowerCase());
      const matchCategoria = filtroCategoria === 0 || p.categoria_id === filtroCategoria;
      const matchEstado = filtroEstado === 'todos' || (filtroEstado === 'activo' && p.activo) || (filtroEstado === 'inactivo' && !p.activo);
      return matchBusqueda && matchCategoria && matchEstado;
    }).sort((a, b) => {
      if (a.activo && !b.activo) return -1;
      if (!a.activo && b.activo) return 1;
      return 0;
    });
  }, [productos, busqueda, filtroCategoria, filtroEstado]);

  const totalPaginas = Math.ceil(productosFiltrados.length / PRODUCTOS_POR_PAGINA);
  const productosPaginados = useMemo(() => {
    const inicio = (paginaActual - 1) * PRODUCTOS_POR_PAGINA;
    return productosFiltrados.slice(inicio, inicio + PRODUCTOS_POR_PAGINA);
  }, [productosFiltrados, paginaActual]);

  const handleBusqueda = (v: string) => { setBusqueda(v); setPaginaActual(1); };
  const handleFiltroCategoria = (v: number) => { setFiltroCategoria(v); setPaginaActual(1); };
  const handleFiltroEstado = (v: typeof filtroEstado) => { setFiltroEstado(v); setPaginaActual(1); };

  const mostrarToast = useCallback((mensaje: string, tipo: 'exito' | 'error') => {
    setToast({ mensaje, tipo }); setTimeout(() => setToast(null), 3000);
  }, []);

  const validarForm = (): boolean => {
    const err: Partial<Record<keyof FormProducto, string>> = {};
    if (!form.nombre.trim()) err.nombre = 'El nombre es obligatorio';
    else if (form.nombre.trim().length < 3) err.nombre = 'Mínimo 3 caracteres';
    else { const existe = productos.find(p => p.nombre.toLowerCase() === form.nombre.trim().toLowerCase() && p.id !== productoEditando); if (existe) err.nombre = 'Ya existe un producto con ese nombre'; }
    if (!form.descripcion.trim()) err.descripcion = 'La descripción es obligatoria';
    if (form.categoria_id === 0) err.categoria_id = 'Selecciona una categoría';
    if (!form.precio_chico || form.precio_chico <= 0) err.precio_chico = 'El precio debe ser mayor a $0';
    if (form.precio_grande !== null && form.precio_grande <= 0) err.precio_grande = 'Debe ser mayor a $0';
    if (form.precio_grande !== null && form.precio_chico && form.precio_grande <= form.precio_chico) err.precio_grande = 'Debe ser mayor al precio chico';
    if (!form.sabor) err.sabor = 'Selecciona un sabor';
    if (!form.tipo) err.tipo = 'Selecciona un tipo';
    setErroresForm(err); return Object.keys(err).length === 0;
  };

  const abrirCrear = () => {
    setForm(formVacio); setErroresForm({}); setModoEdicion(false); setProductoEditando(null); setModalAbierto(true);
    setTiposCategoria([]); setSaboresCategoria([]);
  };

  const abrirEditar = (p: Producto) => {
    // Parsear imagenes del producto (viene como JSONB del backend)
    let imagenesProducto: ImagenGaleria[] = [];
    const prod = productos.find(pr => pr.id === p.id);
    if (prod?.imagenes) {
      const raw = prod.imagenes;
      if (typeof raw === 'string') {
        try { imagenesProducto = JSON.parse(raw); } catch { imagenesProducto = []; }
      } else if (Array.isArray(raw)) {
        imagenesProducto = raw;
      }
    }
    setForm({
      nombre: p.nombre, descripcion: p.descripcion, categoria_id: p.categoria_id,
      precio_chico: p.precio_chico, precio_grande: p.precio_grande, imagen_url: p.imagen_url,
      imagenes: imagenesProducto,
      ingredientes: (() => {
        const raw = p.ingredientes;
        if (Array.isArray(raw)) return raw;
        if (typeof raw === 'string') { try { return JSON.parse(raw); } catch { return []; } }
        return [];
      })(),
      sabor: p.sabor, tamano: p.tamano, tipo: p.tipo, popular: p.popular, activo: p.activo,
      marcar_nuevo: false,
      stock_online: p.stock_online || 0,
    });
    setErroresForm({}); setModoEdicion(true); setProductoEditando(p.id); setModalAbierto(true);
    cargarOpcionesCategoria(p.categoria_id);
  };

  const guardarProducto = async () => {
    if (!validarForm()) return;
    try {
      const tamanoAuto = form.precio_grande ? 'Chico y Grande' : 'Único';
      const body = {
        nombre: form.nombre.trim(), descripcion: form.descripcion.trim(), categoria_id: form.categoria_id,
        precio_chico: form.precio_chico, precio_grande: form.precio_grande, imagen_url: form.imagen_url,
        imagenes: form.imagenes.length > 0 ? form.imagenes : null,
        ingredientes: form.ingredientes.length > 0 ? form.ingredientes : null,
        sabor: form.sabor, tamano: tamanoAuto, tipo: form.tipo, popular: form.popular, activo: form.activo,
        es_nuevo: !modoEdicion && form.marcar_nuevo,
        stock_online: form.stock_online,
      };
      const url = modoEdicion ? `${API_URL}/api/productos/${productoEditando}` : `${API_URL}/api/productos`;
      const method = modoEdicion ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: authHeaders(), body: JSON.stringify(body) });
      const data = await res.json();
      if (data.success) {
        mostrarToast(modoEdicion ? `Producto actualizado` : `Producto creado`, 'exito');
        cargarProductos();
      } else { mostrarToast(data.message || 'Error', 'error'); }
    } catch { mostrarToast('Error de conexión', 'error'); }
    setModalAbierto(false);
  };

  const confirmarEliminar = (p: Producto) => { setProductoEliminar(p); setModalEliminar(true); };
  const eliminarProducto = async () => {
    if (!productoEliminar) return;
    try {
      const res = await fetch(`${API_URL}/api/productos/${productoEliminar.id}`, { method: 'DELETE', headers: authHeaders() });
      const data = await res.json();
      if (data.success) { setProductos(prev => prev.filter(p => p.id !== productoEliminar.id)); mostrarToast(`Producto eliminado`, 'exito'); }
      else mostrarToast(data.message || 'Error', 'error');
    } catch { mostrarToast('Error de conexión', 'error'); }
    setModalEliminar(false); setProductoEliminar(null);
  };
  const toggleEstado = async (id: number) => {
    const p = productos.find(pr => pr.id === id);
    if (!p) return;
    try {
      await fetch(`${API_URL}/api/productos/${id}`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ activo: !p.activo }) });
      setProductos(prev => prev.map(pr => pr.id === id ? { ...pr, activo: !pr.activo, updated_at: new Date().toISOString() } : pr));
      mostrarToast(`"${p.nombre}" ${p.activo ? 'desactivado' : 'activado'}`, 'exito');
    } catch { mostrarToast('Error', 'error'); }
  };
  const quitarNuevo = (id: number) => {
    setProductos(prev => prev.map(p => p.id === id ? { ...p, es_nuevo: false, fecha_nuevo_expira: null } : p));
    mostrarToast('Badge "Nuevo" removido', 'exito');
  };

  const formatearPrecio = (p: number) => `$${p.toLocaleString('es-MX')}`;
 

  const stats = useMemo(() => ({
    total: productos.length, activos: productos.filter(p => p.activo).length,
    inactivos: productos.filter(p => !p.activo).length,
    populares: productos.filter(p => p.popular).length, categorias: new Set(productos.map(p => p.categoria_id)).size,
  }), [productos]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Productos</h2>
          <p className="text-sm text-gray-500 mt-1">Administra el catálogo de productos de Pier Repostería</p>
        </div>
        <button onClick={abrirCrear} className="flex items-center gap-2 bg-pier-verde text-white px-5 py-2.5 rounded-xl font-medium hover:bg-pier-verde-oscuro transition-colors shadow-lg shadow-pier-verde/20">
          <Plus size={18} /> Nuevo Producto
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 lista-escalonada">
        {[
          { icon: Package, bg: 'bg-pier-verde/10', color: 'text-pier-verde', val: stats.total, label: 'Total' },
          { icon: Eye, bg: 'bg-green-50', color: 'text-green-600', val: stats.activos, label: 'Activos' },
          { icon: EyeOff, bg: 'bg-gray-100', color: 'text-gray-500', val: stats.inactivos, label: 'Inactivos' },
          { icon: Star, bg: 'bg-pier-dorado/10', color: 'text-pier-dorado', val: stats.populares, label: 'Populares' },
          { icon: Tag, bg: 'bg-blue-50', color: 'text-blue-600', val: stats.categorias, label: 'Categorías' },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 ${s.bg} rounded-lg flex items-center justify-center`}><s.icon size={20} className={s.color} /></div>
              <div><p className="text-2xl font-bold text-gray-800">{s.val}</p><p className="text-xs text-gray-500">{s.label}</p></div>
            </div>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input type="text" placeholder="Buscar productos..." value={busqueda} onChange={(e) => handleBusqueda(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde" />
            {busqueda && <button onClick={() => handleBusqueda('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><X size={14} /></button>}
          </div>
          <select value={filtroCategoria} onChange={(e) => handleFiltroCategoria(parseInt(e.target.value))}
            className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-pier-verde cursor-pointer">
            <option value={0}>Todas las categorías</option>
            {(categoriasAPI.length > 0 ? categoriasAPI : CATEGORIAS).map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
          <select value={filtroEstado} onChange={(e) => handleFiltroEstado(e.target.value as typeof filtroEstado)}
            className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-pier-verde cursor-pointer">
            <option value="todos">Todos</option><option value="activo">Activos</option><option value="inactivo">Inactivos</option>
          </select>
        </div>
        <p className="text-xs text-gray-400 mt-3">Mostrando {productosPaginados.length} de {productosFiltrados.length} productos</p>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {productosFiltrados.length === 0 ? (
          <div className="py-16 text-center"><Package size={48} className="mx-auto text-gray-300 mb-4" /><h3 className="text-lg font-semibold text-gray-500">No se encontraron productos</h3></div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Producto</th>
                    <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">Categoría</th>
                    <th className="text-right px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Precio</th>
                    <th className="text-center px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">Stock</th>
                    <th className="text-center px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden lg:table-cell">Promos</th>
                    <th className="text-center px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Estado</th>
                    <th className="text-right px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {productosPaginados.map(producto => {
                    const promos = promosPorProducto[producto.id] || [];
                    return (
                      <tr key={producto.id} className="hover:bg-pier-arena/20 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 relative">
                              <img src={producto.imagen_url || "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=100"} alt={producto.nombre} className="w-full h-full object-cover"
                                onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=100'; }} />
                              {producto.popular && (
                                <div className="absolute -top-1 -right-1 w-5 h-5 bg-pier-dorado rounded-full flex items-center justify-center">
                                  <Star size={10} className="text-white fill-white" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="font-semibold text-gray-800 truncate max-w-[180px]">{producto.nombre}</p>
                                {producto.es_nuevo && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-700 font-bold flex-shrink-0">NUEVO</span>
                                )}
                              </div>
                              <p className="text-xs text-gray-400 truncate max-w-[200px]">{producto.descripcion}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 hidden md:table-cell">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-pier-verde/10 text-pier-verde">{producto.categoria}</span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <p className="font-bold text-gray-800">{formatearPrecio(producto.precio_chico)}</p>
                          {producto.precio_grande && <p className="text-[11px] text-gray-400">Grande: {formatearPrecio(producto.precio_grande)}</p>}
                        </td>
                        <td className="px-6 py-4 text-center hidden md:table-cell">
                          {(() => { const stock = producto.stock_online || 0; return stock > 0
                            ? <span className={`text-xs font-semibold px-2 py-1 rounded-lg ${stock <= 5 ? 'bg-red-50 text-red-600' : stock <= 15 ? 'bg-yellow-50 text-yellow-700' : 'bg-green-50 text-green-700'}`}>{stock}</span>
                            : <span className="text-xs font-bold px-2 py-1 rounded-lg bg-red-100 text-red-700">Agotado</span>;
                          })()}
                        </td>
                        {/* Promos activas */}
                        <td className="px-6 py-4 text-center hidden lg:table-cell">
                          {promos.length > 0 ? (
                            <div className="flex flex-wrap justify-center gap-1">
                              {promos.map((pr, i) => {
                                const Icon = PROMO_ICON[pr.tipo];
                                return (
                                  <span key={i} className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-semibold ${PROMO_COLOR[pr.tipo]}`}>
                                    <Icon size={10} /> {pr.label}
                                  </span>
                                );
                              })}
                            </div>
                          ) : (
                            <span className="text-xs text-gray-300">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button onClick={() => toggleEstado(producto.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                              producto.activo ? 'bg-green-50 text-green-700 hover:bg-green-100' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                            }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${producto.activo ? 'bg-green-500' : 'bg-gray-400'}`} />
                            {producto.activo ? 'Activo' : 'Inactivo'}
                          </button>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {producto.es_nuevo && (
                              <button onClick={() => quitarNuevo(producto.id)} className="p-2 text-purple-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-all" title="Quitar badge Nuevo">
                                <Sparkles size={16} />
                              </button>
                            )}
                            <button onClick={() => abrirEditar(producto)} className="p-2 text-gray-400 hover:text-pier-verde hover:bg-pier-verde/10 rounded-lg transition-all" title="Editar">
                              <Edit3 size={16} />
                            </button>
                            <button onClick={() => confirmarEliminar(producto)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all" title="Eliminar">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {totalPaginas > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
                <p className="text-xs text-gray-500">Página {paginaActual} de {totalPaginas}</p>
                <div className="flex items-center gap-1">
                  <button onClick={() => setPaginaActual(p => Math.max(1, p - 1))} disabled={paginaActual === 1}
                    className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"><ChevronLeft size={16} /></button>
                  {Array.from({ length: totalPaginas }, (_, i) => i + 1).map(p => (
                    <button key={p} onClick={() => setPaginaActual(p)}
                      className={`w-8 h-8 rounded-lg text-xs font-medium ${p === paginaActual ? 'bg-pier-verde text-white' : 'text-gray-600 hover:bg-gray-100'}`}>{p}</button>
                  ))}
                  <button onClick={() => setPaginaActual(p => Math.min(totalPaginas, p + 1))} disabled={paginaActual === totalPaginas}
                    className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"><ChevronRight size={16} /></button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* MODAL CREAR / EDITAR */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm anim-velo" onClick={() => setModalAbierto(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col anim-pop">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div>
                <h3 className="text-lg font-bold text-gray-800">{modoEdicion ? 'Editar Producto' : 'Nuevo Producto'}</h3>
                <p className="text-xs text-gray-500 mt-0.5">{modoEdicion ? 'Modifica los datos del producto' : 'Completa todos los campos obligatorios'}</p>
              </div>
              <button onClick={() => setModalAbierto(false)} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"><X size={18} /></button>
            </div>

            <div className="px-6 py-5 space-y-5 overflow-y-auto flex-1">
              {/* Promos activas del producto (solo en edición) */}
              {modoEdicion && productoEditando && promosPorProducto[productoEditando] && (
                <div className="p-4 bg-pier-arena/30 rounded-xl border border-pier-dorado/20">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-gray-700">Promociones activas</p>
                    <Link to="/empleado/promociones" className="text-xs text-pier-verde hover:text-pier-verde-oscuro font-medium">
                      Gestionar en Promociones →
                    </Link>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {promosPorProducto[productoEditando].map((pr, i) => {
                      const Icon = PROMO_ICON[pr.tipo];
                      return (
                        <span key={i} className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium ${PROMO_COLOR[pr.tipo]}`}>
                          <Icon size={12} /> {pr.label} <span className="text-gray-400">·</span> <span className="font-normal">{pr.detalle}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Nombre */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nombre <span className="text-red-500">*</span></label>
                <input type="text" value={form.nombre} onChange={(e) => { setForm(p => ({ ...p, nombre: e.target.value })); if (erroresForm.nombre) setErroresForm(p => ({ ...p, nombre: undefined })); }}
                  placeholder="Ej: Pastel Tres Leches con Durazno" className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none ${erroresForm.nombre ? 'border-red-300 focus:border-red-500 focus:ring-1 focus:ring-red-500' : 'border-gray-200 focus:border-pier-verde focus:ring-1 focus:ring-pier-verde'}`} />
                {erroresForm.nombre && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertTriangle size={12} /> {erroresForm.nombre}</p>}
              </div>

              {/* Descripción */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Descripción <span className="text-red-500">*</span></label>
                <textarea value={form.descripcion} onChange={(e) => { setForm(p => ({ ...p, descripcion: e.target.value })); if (erroresForm.descripcion) setErroresForm(p => ({ ...p, descripcion: undefined })); }}
                  placeholder="Describe el producto..." rows={3} className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none resize-none ${erroresForm.descripcion ? 'border-red-300 focus:border-red-500 focus:ring-1 focus:ring-red-500' : 'border-gray-200 focus:border-pier-verde focus:ring-1 focus:ring-pier-verde'}`} />
                {erroresForm.descripcion && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertTriangle size={12} /> {erroresForm.descripcion}</p>}
              </div>

              {/* Ingredientes */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Ingredientes principales <span className="text-gray-400 font-normal">({form.ingredientes.length} agregados)</span>
                </label>
                <div className="flex gap-2 mb-2">
                  <input type="text" value={inputIngrediente} onChange={(e) => setInputIngrediente(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') { e.preventDefault(); const val = inputIngrediente.trim(); if (val && !form.ingredientes.includes(val)) { setForm(p => ({ ...p, ingredientes: [...p.ingredientes, val] })); setInputIngrediente(''); } }
                    }}
                    placeholder="Escribe y presiona Enter..." className="flex-1 px-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde" />
                  <button type="button" onClick={() => { const val = inputIngrediente.trim(); if (val && !form.ingredientes.includes(val)) { setForm(p => ({ ...p, ingredientes: [...p.ingredientes, val] })); setInputIngrediente(''); } }}
                    disabled={!inputIngrediente.trim()}
                    className="px-4 py-2 bg-pier-verde text-white rounded-xl text-sm font-medium hover:bg-pier-verde-oscuro disabled:opacity-40 disabled:cursor-not-allowed">
                    <Plus size={16} />
                  </button>
                </div>
                {form.ingredientes.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {form.ingredientes.map((ing, i) => (
                      <span key={i} className="inline-flex items-center gap-1.5 bg-pier-arena px-3 py-1.5 rounded-lg text-sm text-gray-700">
                        {ing}
                        <button type="button" onClick={() => setForm(p => ({ ...p, ingredientes: p.ingredientes.filter((_, idx) => idx !== i) }))}
                          className="text-gray-400 hover:text-red-500 transition-colors"><X size={14} /></button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Categoría */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Categoría <span className="text-red-500">*</span></label>
                <select value={form.categoria_id} onChange={(e) => {
                  const catId = parseInt(e.target.value);
                  setForm(p => ({ ...p, categoria_id: catId, tipo: '', sabor: '' }));
                  if (erroresForm.categoria_id) setErroresForm(p => ({ ...p, categoria_id: undefined }));
                  cargarOpcionesCategoria(catId);
                }}
                  className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none cursor-pointer ${erroresForm.categoria_id ? 'border-red-300' : 'border-gray-200 focus:border-pier-verde'}`}>
                  <option value={0}>Seleccionar categoría</option>
                  {(categoriasAPI.length > 0 ? categoriasAPI : CATEGORIAS).map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
                {erroresForm.categoria_id && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertTriangle size={12} /> {erroresForm.categoria_id}</p>}
              </div>

              {/* Sabor + Tipo (dinámicos por categoría) */}
              {form.categoria_id > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Sabor */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Sabor <span className="text-red-500">*</span></label>
                    {cargandoOpciones ? (
                      <div className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-400">Cargando...</div>
                    ) : (
                      <>
                        <select value={form.sabor} onChange={(e) => { setForm(p => ({ ...p, sabor: e.target.value })); if (erroresForm.sabor) setErroresForm(p => ({ ...p, sabor: undefined })); }}
                          className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none cursor-pointer ${erroresForm.sabor ? 'border-red-300' : 'border-gray-200 focus:border-pier-verde'}`}>
                          <option value="">Seleccionar sabor</option>
                          {saboresCategoria.map(s => <option key={s.id} value={s.nombre}>{s.nombre}</option>)}
                        </select>
                        <div className="flex items-center gap-1 mt-1.5">
                          <button type="button" onClick={() => { setModalAgregarOpcion({ tipo: 'sabor' }); setNombreNuevaOpcion(''); }}
                            className="text-[11px] text-pier-verde hover:text-pier-verde-oscuro font-medium flex items-center gap-1">
                            <Plus size={12} /> Agregar sabor
                          </button>
                          {form.sabor && saboresCategoria.find(s => s.nombre === form.sabor) && (
                            <>
                              <span className="text-gray-300 mx-1">|</span>
                              <button type="button" onClick={() => { const op = saboresCategoria.find(s => s.nombre === form.sabor); if (op) { setModalAgregarOpcion({ tipo: 'sabor', editando: op }); setNombreNuevaOpcion(op.nombre); } }}
                                className="text-[11px] text-blue-500 hover:text-blue-700 font-medium flex items-center gap-1">
                                <Edit3 size={10} /> Editar
                              </button>
                              <button type="button" onClick={() => { const op = saboresCategoria.find(s => s.nombre === form.sabor); if (op && confirm(`¿Eliminar sabor "${op.nombre}"?`)) eliminarOpcion(op.id, 'sabor'); }}
                                className="text-[11px] text-red-400 hover:text-red-600 font-medium flex items-center gap-1">
                                <Trash2 size={10} /> Eliminar
                              </button>
                            </>
                          )}
                        </div>
                      </>
                    )}
                    {erroresForm.sabor && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertTriangle size={12} /> {erroresForm.sabor}</p>}
                  </div>
                  {/* Tipo */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tipo de producto <span className="text-red-500">*</span></label>
                    {cargandoOpciones ? (
                      <div className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-400">Cargando...</div>
                    ) : (
                      <>
                        <select value={form.tipo} onChange={(e) => { setForm(p => ({ ...p, tipo: e.target.value })); if (erroresForm.tipo) setErroresForm(p => ({ ...p, tipo: undefined })); }}
                          className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none cursor-pointer ${erroresForm.tipo ? 'border-red-300' : 'border-gray-200 focus:border-pier-verde'}`}>
                          <option value="">Seleccionar tipo</option>
                          {tiposCategoria.map(t => <option key={t.id} value={t.nombre}>{t.nombre}</option>)}
                        </select>
                        <div className="flex items-center gap-1 mt-1.5">
                          <button type="button" onClick={() => { setModalAgregarOpcion({ tipo: 'tipo' }); setNombreNuevaOpcion(''); }}
                            className="text-[11px] text-pier-verde hover:text-pier-verde-oscuro font-medium flex items-center gap-1">
                            <Plus size={12} /> Agregar tipo
                          </button>
                          {form.tipo && tiposCategoria.find(t => t.nombre === form.tipo) && (
                            <>
                              <span className="text-gray-300 mx-1">|</span>
                              <button type="button" onClick={() => { const op = tiposCategoria.find(t => t.nombre === form.tipo); if (op) { setModalAgregarOpcion({ tipo: 'tipo', editando: op }); setNombreNuevaOpcion(op.nombre); } }}
                                className="text-[11px] text-blue-500 hover:text-blue-700 font-medium flex items-center gap-1">
                                <Edit3 size={10} /> Editar
                              </button>
                              <button type="button" onClick={() => { const op = tiposCategoria.find(t => t.nombre === form.tipo); if (op && confirm(`¿Eliminar tipo "${op.nombre}"?`)) eliminarOpcion(op.id, 'tipo'); }}
                                className="text-[11px] text-red-400 hover:text-red-600 font-medium flex items-center gap-1">
                                <Trash2 size={10} /> Eliminar
                              </button>
                            </>
                          )}
                        </div>
                      </>
                    )}
                    {erroresForm.tipo && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertTriangle size={12} /> {erroresForm.tipo}</p>}
                  </div>
                </div>
              )}

              {/* Precios */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Precio (Chico/Único) <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input type="number" value={form.precio_chico || ''} onChange={(e) => { setForm(p => ({ ...p, precio_chico: parseFloat(e.target.value) || 0 })); if (erroresForm.precio_chico) setErroresForm(p => ({ ...p, precio_chico: undefined })); }}
                      placeholder="0.00" min={0} step={5} className={`w-full pl-9 pr-4 py-2.5 border rounded-xl text-sm focus:outline-none ${erroresForm.precio_chico ? 'border-red-300' : 'border-gray-200 focus:border-pier-verde'}`} />
                  </div>
                  {erroresForm.precio_chico && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertTriangle size={12} /> {erroresForm.precio_chico}</p>}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Precio Grande <span className="text-xs text-gray-400 font-normal">(opcional)</span></label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input type="number" value={form.precio_grande ?? ''} onChange={(e) => { setForm(p => ({ ...p, precio_grande: e.target.value === '' ? null : parseFloat(e.target.value) || 0 })); if (erroresForm.precio_grande) setErroresForm(p => ({ ...p, precio_grande: undefined })); }}
                      placeholder="Dejar vacío si no aplica" min={0} step={5} className={`w-full pl-9 pr-4 py-2.5 border rounded-xl text-sm focus:outline-none ${erroresForm.precio_grande ? 'border-red-300' : 'border-gray-200 focus:border-pier-verde'}`} />
                  </div>
                  {erroresForm.precio_grande && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertTriangle size={12} /> {erroresForm.precio_grande}</p>}
                </div>
              </div>

              {/* Stock + Tamaño auto */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Stock disponible (online)</label>
                  <input type="number" value={form.stock_online} onChange={(e) => setForm(p => ({ ...p, stock_online: parseInt(e.target.value) || 0 }))}
                    placeholder="0 = sin límite" min={0} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde" />
                  <p className="text-[11px] text-gray-400 mt-1">0 = sin límite de stock</p>
                </div>
                <div className="flex items-end">
                  <div className="w-full p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <p className="text-xs text-gray-500">
                      <span className="font-semibold text-gray-700">Tamaño:</span>{' '}
                      {form.precio_grande ? 'Chico y Grande' : 'Único'}
                      <span className="text-gray-400"> — automático según precios</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Imagen */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Imagen del producto</label>
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 border-2 border-dashed border-gray-200">
                    {form.imagen_url ? (
                      <img src={form.imagen_url || undefined} alt="Preview" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400"><ImageIcon size={24} /></div>
                    )}
                  </div>
                  <div className="flex-1">
                    <label className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 rounded-xl text-sm cursor-pointer hover:bg-gray-50 transition-colors">
                      <ImageIcon size={16} className="text-gray-400" />
                      <span className="text-gray-500">{subiendoImagen ? 'Subiendo...' : form.imagen_url ? 'Cambiar imagen' : 'Seleccionar imagen'}</span>
                      <input type="file" accept="image/*" className="hidden" disabled={subiendoImagen}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const url = await subirImagen(file);
                          if (url) setForm(p => ({ ...p, imagen_url: url }));
                          else mostrarToast('Error al subir imagen', 'error');
                        }} />
                    </label>
                    {form.imagen_url && <p className="text-[11px] text-green-600 mt-1 flex items-center gap-1"><Check size={10} /> Imagen cargada en Cloudinary</p>}
                  </div>
                </div>
              </div>

              {/* Galería de imágenes */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Galería de imágenes <span className="text-gray-400 font-normal">({form.imagenes.length}/7 — opcional)</span>
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {form.imagenes.map((img, idx) => (
                    <div key={idx} className="relative w-full aspect-square rounded-xl overflow-hidden bg-gray-100 border-2 border-gray-200 group">
                      <img src={img.url} alt={`Galería ${idx + 1}`} className="w-full h-full object-cover" />
                      <button type="button" onClick={() => eliminarImagenGaleria(idx)}
                        className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg">
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  {form.imagenes.length < 7 && (
                    <label className="w-full aspect-square rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:border-pier-verde hover:bg-pier-verde/5 transition-colors">
                      {subiendoGaleria ? (
                        <div className="w-5 h-5 border-2 border-pier-verde border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <>
                          <Plus size={20} className="text-gray-400" />
                          <span className="text-[10px] text-gray-400 mt-1">Agregar</span>
                        </>
                      )}
                      <input type="file" accept="image/*" className="hidden" disabled={subiendoGaleria}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const img = await subirImagenGaleria(file);
                          if (img) setForm(p => ({ ...p, imagenes: [...p.imagenes, img] }));
                          else mostrarToast('Error al subir imagen', 'error');
                          e.target.value = '';
                        }} />
                    </label>
                  )}
                </div>
              </div>

              {/* Popular + Estado */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Producto popular</label>
                  <button type="button" onClick={() => setForm(p => ({ ...p, popular: !p.popular }))}
                    className={`w-full px-4 py-2.5 rounded-xl text-sm font-medium border flex items-center justify-center gap-2 ${
                      form.popular ? 'bg-pier-dorado/10 border-pier-dorado/30 text-pier-dorado' : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                    }`}>
                    <Star size={16} className={form.popular ? 'fill-pier-dorado' : ''} />
                    {form.popular ? 'Marcado como popular' : 'No es popular'}
                  </button>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Estado</label>
                  <button type="button" onClick={() => setForm(p => ({ ...p, activo: !p.activo }))}
                    className={`w-full px-4 py-2.5 rounded-xl text-sm font-medium border flex items-center justify-center gap-2 ${
                      form.activo ? 'bg-green-50 border-green-200 text-green-700' : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                    }`}>
                    {form.activo ? <Eye size={16} /> : <EyeOff size={16} />}
                    {form.activo ? 'Activo (visible)' : 'Inactivo (oculto)'}
                  </button>
                </div>
              </div>

              {/* MARCAR COMO NUEVO (solo al crear) */}
              {!modoEdicion && (
                <div className="p-4 rounded-xl border border-purple-100 bg-purple-50/50">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Sparkles size={18} className="text-purple-500" />
                      <p className="text-sm font-semibold text-gray-700">Marcar como producto nuevo</p>
                    </div>
                    <button type="button" onClick={() => setForm(p => ({ ...p, marcar_nuevo: !p.marcar_nuevo }))}
                      className={`relative w-11 h-6 rounded-full transition-colors ${form.marcar_nuevo ? 'bg-purple-500' : 'bg-gray-300'}`}>
                      <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${form.marcar_nuevo ? 'left-[22px]' : 'left-0.5'}`} />
                    </button>
                  </div>
                  {form.marcar_nuevo && (
                    <div className="flex items-start gap-2 mt-2">
                      <Info size={14} className="text-purple-500 mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-purple-700">
                        El badge <span className="font-bold">"Nuevo"</span> aparecerá junto al producto por <span className="font-bold">14 días</span> y se retirará automáticamente.
                        Puedes quitarlo antes desde la tabla de productos o desde Promociones.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Link a promociones (solo en edición) */}
              {modoEdicion && (
                <Link to="/empleado/promociones"
                  className="flex items-center justify-center gap-2 p-3 border-2 border-dashed border-gray-200 rounded-xl text-gray-500 hover:border-pier-verde hover:text-pier-verde transition-colors text-sm font-medium">
                  <Megaphone size={16} /> Agregar oferta relámpago, temporada o destacado desde Promociones
                </Link>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50/50">
              <button onClick={() => setModalAbierto(false)} className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50">Cancelar</button>
              <button onClick={guardarProducto} className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-pier-verde rounded-xl hover:bg-pier-verde-oscuro shadow-lg shadow-pier-verde/20">
                <Check size={16} /> {modoEdicion ? 'Guardar Cambios' : 'Crear Producto'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ELIMINAR */}
      {modalEliminar && productoEliminar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm anim-velo" onClick={() => { setModalEliminar(false); setProductoEliminar(null); }} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center anim-pop">
            <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4"><Trash2 size={24} className="text-red-500" /></div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">Eliminar producto</h3>
            <p className="text-sm text-gray-500 mb-1">¿Eliminar <span className="font-bold">"{productoEliminar.nombre}"</span>?</p>
            <p className="text-xs text-gray-400 mt-3">Esta acción no se puede deshacer.</p>
            <div className="flex gap-3 mt-6">
              <button onClick={() => { setModalEliminar(false); setProductoEliminar(null); }} className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200">Cancelar</button>
              <button onClick={eliminarProducto} className="flex-1 px-4 py-2.5 text-sm font-medium bg-red-500 text-white rounded-xl hover:bg-red-600">Eliminar</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL AGREGAR/EDITAR OPCIÓN */}
      {modalAgregarOpcion && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm anim-velo" onClick={() => { setModalAgregarOpcion(null); setNombreNuevaOpcion(''); }} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 anim-pop">
            <h3 className="text-lg font-bold text-gray-800 mb-4">
              {modalAgregarOpcion.editando ? 'Editar' : 'Agregar'} {modalAgregarOpcion.tipo === 'tipo' ? 'tipo de producto' : 'sabor'}
            </h3>
            <p className="text-xs text-gray-500 mb-3">
              Categoría: <span className="font-semibold">{(categoriasAPI.length > 0 ? categoriasAPI : CATEGORIAS).find(c => c.id === form.categoria_id)?.nombre}</span>
            </p>
            <input type="text" value={nombreNuevaOpcion} onChange={(e) => setNombreNuevaOpcion(e.target.value)}
              placeholder={`Nombre del ${modalAgregarOpcion.tipo === 'tipo' ? 'tipo' : 'sabor'}...`}
              autoFocus
              onKeyDown={(e) => { if (e.key === 'Enter') agregarOpcion(); }}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde mb-4" />
            <div className="flex gap-3">
              <button onClick={() => { setModalAgregarOpcion(null); setNombreNuevaOpcion(''); }}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200">Cancelar</button>
              <button onClick={agregarOpcion} disabled={!nombreNuevaOpcion.trim()}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-pier-verde rounded-xl hover:bg-pier-verde-oscuro disabled:opacity-40 disabled:cursor-not-allowed">
                {modalAgregarOpcion.editando ? 'Guardar' : 'Agregar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertTriangle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.mensaje}</p>
            <button onClick={() => setToast(null)} className="ml-2 text-gray-400 hover:text-gray-600"><X size={14} /></button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionProductos;