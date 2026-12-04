import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus, Search, Pencil, X, Eye, EyeOff, Image as ImageIcon, Package,
  ChevronLeft, ChevronRight, Sparkles, LoaderCircle,
} from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { usarVistaDesdeCopia } from '../../pwa/estadoPwa';
import { useAreaPersonal } from '../turno/turno';
import { textoError } from '../../direccion/componentes/ventas/utilidadesVentas';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import FranjaKpi from '../../components/admin/FranjaKpi';
import Boton from '../../components/admin/Boton';
import Insignia from '../../components/admin/Insignia';
import EstadoVacio from '../../components/admin/EstadoVacio';
import Aviso from '../../components/admin/Aviso';
import Dialogo from '../../components/admin/Dialogo';
import Segmentado, { type OpcionSegmentado } from '../../components/admin/Segmentado';
import { clasesTabla } from '../../components/admin/clasesTabla';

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
  /** Bebida que el cliente pide fría o caliente (migración 013) */
  opcion_temperatura: boolean;
  /** Precio de la fría si es distinto; null: cuesta lo mismo */
  precio_frio_chico: number | null;
  precio_frio_grande: number | null;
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
  activo: boolean;
  /** Solo al crear: al editar no se manda (no le quita «Nuevo» a nadie) */
  marcar_nuevo: boolean;
  /** Solo al crear: después se ajusta en la pestaña Existencias */
  stock_online: number;
  /** Bebida: el cliente elige fría o caliente */
  opcion_temperatura: boolean;
  /** Con la opción: misma tarifa fría y caliente (si no, se capturan los precios de la fría) */
  mismo_precio_temperatura: boolean;
  precio_frio_chico: number | null;
  precio_frio_grande: number | null;
}

type FiltroEstado = 'todos' | 'activo' | 'inactivo';

// ============================================
// OPCIONES
// ============================================
interface OpcionCategoria {
  id: number;
  nombre: string;
}

const OPCIONES_ESTADO: readonly OpcionSegmentado<FiltroEstado>[] = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'activo', etiqueta: 'Visibles' },
  { valor: 'inactivo', etiqueta: 'Ocultos' },
];

// Nombre legible de cada promoción activa (sin colores: solo el estado lleva color)
const NOMBRE_PROMO: Record<PromoActiva['tipo'], string> = {
  nuevo: 'Nuevo', relampago: 'Relámpago', temporada: 'Temporada', destacado: 'Destacado', banner: 'Banner',
};
const NOMBRE_DESTACADO: Record<string, string> = {
  mas_vendido: 'Más vendido', popular: 'Popular', favorito: 'Favorito', premium: 'Premium',
};
const textoPromo = (promo: PromoActiva): string => {
  if (promo.tipo === 'relampago') return `${NOMBRE_PROMO.relampago} ${promo.label}`;
  if (promo.tipo === 'destacado') return NOMBRE_DESTACADO[promo.label] ?? promo.label;
  if (promo.tipo === 'temporada') return promo.label;
  return NOMBRE_PROMO[promo.tipo];
};

// Campos del formulario con el sistema de diseño del panel (contrato §1)
const BASE_CAMPO =
  'rounded-lg border bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-1';
const campo = (error?: string) =>
  `${BASE_CAMPO} ${error ? 'border-red-300 focus:border-red-600 focus:ring-red-600' : 'border-stone-300 focus:border-acento focus:ring-acento'}`;
const ETIQUETA = 'mb-1.5 block text-sm font-medium text-stone-700';
const OPCIONAL = 'font-normal text-stone-400';
const BOTON_ICONO =
  'inline-flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900';
const ENLACE_TEXTO = 'inline-flex items-center gap-1 text-xs font-medium text-acento hover:underline';

const ErrorCampo = ({ mensaje }: { mensaje?: string }) =>
  mensaje ? <p className="mt-1 text-xs text-red-700">{mensaje}</p> : null;

/** Foto pequeña del producto; sin foto (o si no carga) queda un recuadro gris */
const Miniatura = ({ url }: { url: string }) => (
  <div className="relative h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg bg-stone-100">
    <ImageIcon size={16} className="absolute inset-0 m-auto text-stone-400" aria-hidden="true" />
    {url && (
      <img
        src={url}
        alt=""
        loading="lazy"
        className="relative h-full w-full object-cover"
        onError={(e) => { e.currentTarget.style.display = 'none'; }}
      />
    )}
  </div>
);

const formVacio: FormProducto = {
  nombre: '', descripcion: '', categoria_id: 0, precio_chico: 0, precio_grande: null,
  imagen_url: '', imagenes: [], ingredientes: [], sabor: '', tamano: '', tipo: '', activo: true, marcar_nuevo: true,
  stock_online: 0,
  opcion_temperatura: false, mismo_precio_temperatura: true, precio_frio_chico: null, precio_frio_grande: null,
};

// La opción fría o caliente se ofrece en las categorías de bebidas (por su
// nombre) y en cualquier producto que ya la tenga
const PALABRAS_BEBIDA = /bebida|caf[eé]|frap|\bt[eé]s?\b|tisana|smoothie|jugo|soda|malteada/i;
const esCategoriaBebida = (nombre: string | undefined): boolean => PALABRAS_BEBIDA.test(nombre ?? '');
const numeroONulo = (valor: string | number | boolean | null | undefined): number | null => {
  const n = valor === null || valor === undefined || valor === '' ? NaN : parseFloat(String(valor));
  return Number.isFinite(n) ? n : null;
};

const PRODUCTOS_POR_PAGINA = 10;

// Sin conexión el catálogo puede venir de la copia guardada: un PUT armado con
// datos viejos pisaría cambios recientes (Diseno_PWA.md §3.4)
const TEXTO_COPIA = 'Estás viendo una copia guardada sin conexión. Recarga la página con conexión para editar.';

interface GestionProductosProps {
  /** Dentro de las pestañas de Dirección › Productos: sin h1 propio y con
   *  "Nuevo producto" en la barra de filtros */
  incrustada?: boolean;
}

// ============================================
// COMPONENTE
// ============================================
const GestionProductos = ({ incrustada = false }: GestionProductosProps) => {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  /** Motivo de la última carga fallida; sin productos en pantalla se muestra en lugar del falso vacío */
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const vistaCopia = usarVistaDesdeCopia();
  const [categoriasAPI, setCategoriasAPI] = useState<{id:number;nombre:string}[]>([]);
  const [promosPorProducto, setPromosPorProducto] = useState<Record<number, PromoActiva[]>>({});

  // La página se usa en empleado, gerencia y dirección: Promociones vive en el
  // mismo panel, salvo en empleado, que ya no la tiene en su menú (§3.5)
  const area = useAreaPersonal();
  const rutaPromociones = area === '/empleado' ? null : `${area}/promociones`;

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
      // Con token, como las demás lecturas del editor: con conexión siempre lo del servidor
      const res = await fetch(`${API_URL}/api/categoria-opciones/${categoriaId}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` },
      });
      const data = await res.json();
      if (data.success) { setTiposCategoria(data.tipos); setSaboresCategoria(data.sabores); }
    } catch { console.error('Error cargando opciones'); }
    finally { setCargandoOpciones(false); }
  }, []);

  const agregarOpcion = async () => {
    if (!modalAgregarOpcion || !nombreNuevaOpcion.trim() || !form.categoria_id || vistaCopia) return;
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
    if (vistaCopia) return;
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
      // Con token: con conexión el service worker siempre trae lo del servidor,
      // así el formulario edita lo real; sin conexión da la copia de esta
      // persona y guardar queda bloqueado (vistaCopia)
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
          opcion_temperatura: p.opcion_temperatura === true,
          precio_frio_chico: numeroONulo(p.precio_frio_chico), precio_frio_grande: numeroONulo(p.precio_frio_grande),
          popular: Boolean(p.popular), activo: Boolean(p.activo), es_nuevo: Boolean(p.es_nuevo),
          fecha_nuevo_expira: p.fecha_nuevo_expira ? String(p.fecha_nuevo_expira) : null,
          created_at: String(p.created_at), updated_at: String(p.updated_at),
          rating: parseFloat(String(p.rating || 0)), reviews: parseInt(String(p.reviews || 0)),
        })));
        setErrorCarga(null);
      } else {
        // Sin conexión y sin copia llega el mensaje del service worker
        setErrorCarga(prodData.message || 'No se pudo cargar el catálogo. Intenta de nuevo.');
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
          if (p.tipo === 'relampago') { entry.label = `-${Number(p.descuento_porcentaje)}%`; entry.detalle = `$${p.precio_oferta} (era $${p.precio_original})`; }
          else if (p.tipo === 'banner') { entry.label = 'Banner'; entry.detalle = String(p.titulo_banner || ''); }
          else if (p.tipo === 'temporada') { entry.label = String(p.nombre_temporada || 'Temporada'); entry.detalle = ''; }
          else if (p.tipo === 'destacado') { entry.label = String(p.badge_destacado || 'Destacado'); entry.detalle = 'Sin expiración'; }
          else if (p.tipo === 'nuevo') { entry.label = 'Nuevo'; entry.detalle = ''; }
          if (!map[pid]) map[pid] = [];
          map[pid].push(entry);
        });
        setPromosPorProducto(map);
      }
    } catch (e) {
      console.error('Error cargando productos');
      setErrorCarga(textoError(e));
    }
    finally { setCargando(false); }
  };

  useEffect(() => { cargarProductos(); }, []);

  const reintentar = () => {
    setCargando(true);
    setErrorCarga(null);
    void cargarProductos();
  };

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(cargarProductos, 60000);

  const [busqueda, setBusqueda] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState<number>(0);
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>('todos');
  const [paginaActual, setPaginaActual] = useState(1);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [productoEditando, setProductoEditando] = useState<number | null>(null);
  const [form, setForm] = useState<FormProducto>(formVacio);
  const [erroresForm, setErroresForm] = useState<Partial<Record<keyof FormProducto, string>>>({});
  const [guardando, setGuardando] = useState(false);
  // Producto con «Ocultar»/«Mostrar» o «Quitar etiqueta Nuevo» en camino
  const [accionEnCurso, setAccionEnCurso] = useState<number | null>(null);
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);

  // Bebida fría o caliente: la sección se ve en categorías de bebidas o si el producto ya la tiene
  const mostrarTemperatura = form.opcion_temperatura || esCategoriaBebida(categoriasAPI.find((c) => c.id === form.categoria_id)?.nombre);
  const preciosDistintos = form.opcion_temperatura && !form.mismo_precio_temperatura;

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
    if (form.opcion_temperatura && !form.mismo_precio_temperatura) {
      if (!form.precio_frio_chico || form.precio_frio_chico <= 0) err.precio_frio_chico = 'Escribe el precio de la fría';
      if (form.precio_grande !== null && (!form.precio_frio_grande || form.precio_frio_grande <= 0)) err.precio_frio_grande = 'Escribe el precio de la fría grande';
    }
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
      sabor: p.sabor, tamano: p.tamano, tipo: p.tipo, activo: p.activo,
      marcar_nuevo: false,
      stock_online: p.stock_online || 0,
      opcion_temperatura: p.opcion_temperatura,
      mismo_precio_temperatura: p.precio_frio_chico === null,
      precio_frio_chico: p.precio_frio_chico, precio_frio_grande: p.precio_frio_grande,
    });
    setErroresForm({}); setModoEdicion(true); setProductoEditando(p.id); setModalAbierto(true);
    cargarOpcionesCategoria(p.categoria_id);
  };

  const guardarProducto = async () => {
    if (guardando || vistaCopia || !validarForm()) return;
    setGuardando(true);
    try {
      const tamanoAuto = form.precio_grande ? 'Chico y Grande' : 'Único';
      // precio_grande vacío viaja como null: al editar, el servidor lo borra (§4.6)
      const comunes = {
        nombre: form.nombre.trim(), descripcion: form.descripcion.trim(), categoria_id: form.categoria_id,
        precio_chico: form.precio_chico, precio_grande: form.precio_grande, imagen_url: form.imagen_url,
        imagenes: form.imagenes.length > 0 ? form.imagenes : null,
        ingredientes: form.ingredientes.length > 0 ? form.ingredientes : null,
        sabor: form.sabor, tamano: tamanoAuto, tipo: form.tipo,
        // Bebida fría o caliente: sin la opción o con el mismo precio, el servidor borra los precios de la fría
        opcion_temperatura: form.opcion_temperatura,
        mismo_precio_temperatura: form.mismo_precio_temperatura,
        precio_frio_chico: form.opcion_temperatura && !form.mismo_precio_temperatura ? form.precio_frio_chico : null,
        precio_frio_grande: form.opcion_temperatura && !form.mismo_precio_temperatura && form.precio_grande !== null ? form.precio_frio_grande : null,
      };
      // Al editar no se mandan stock_online, es_nuevo ni popular: pisaban las
      // existencias y le quitaban «Nuevo» al producto (contrato §3.5). La
      // existencia se ajusta en Existencias y «popular» lo recalcula el servidor.
      const body = modoEdicion
        ? { ...comunes, activo: form.activo }
        : { ...comunes, es_nuevo: form.marcar_nuevo, stock_online: form.stock_online };
      const url = modoEdicion ? `${API_URL}/api/productos/${productoEditando}` : `${API_URL}/api/productos`;
      const method = modoEdicion ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: authHeaders(), body: JSON.stringify(body) });
      const data = await res.json();
      // Se cierra solo si se guardó: con un error queda abierto con lo capturado
      if (data.success) {
        mostrarToast(modoEdicion ? `Producto actualizado` : `Producto creado`, 'exito');
        setModalAbierto(false);
        cargarProductos();
      } else { mostrarToast(data.message || 'Error', 'error'); }
    } catch { mostrarToast('Error de conexión', 'error'); }
    finally { setGuardando(false); }
  };

  // Una sola acción para ocultar o mostrar en la tienda (el DELETE del
  // backend también solo lo ocultaba). Cambia la pantalla hasta que el
  // servidor confirma.
  const toggleEstado = async (p: Producto) => {
    if (accionEnCurso !== null || vistaCopia) return;
    setAccionEnCurso(p.id);
    try {
      const res = await fetch(`${API_URL}/api/productos/${p.id}`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ activo: !p.activo }) });
      const data = await res.json();
      if (data.success) {
        const activo = Boolean(data.producto?.activo);
        setProductos(prev => prev.map(pr => pr.id === p.id ? { ...pr, activo } : pr));
        mostrarToast(activo ? `"${p.nombre}" ya se muestra en la tienda` : `"${p.nombre}" quedó oculto en la tienda`, 'exito');
      } else mostrarToast(data.message || 'No se pudo cambiar el producto', 'error');
    } catch { mostrarToast('Error de conexión', 'error'); }
    finally { setAccionEnCurso(null); }
  };

  const quitarNuevo = async (p: Producto) => {
    if (accionEnCurso !== null || vistaCopia) return;
    setAccionEnCurso(p.id);
    try {
      const res = await fetch(`${API_URL}/api/productos/${p.id}`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ es_nuevo: false }) });
      const data = await res.json();
      if (data.success) {
        setProductos(prev => prev.map(pr => pr.id === p.id ? { ...pr, es_nuevo: false } : pr));
        mostrarToast(`"${p.nombre}" ya no lleva la etiqueta Nuevo`, 'exito');
      } else mostrarToast(data.message || 'No se pudo quitar la etiqueta', 'error');
    } catch { mostrarToast('Error de conexión', 'error'); }
    finally { setAccionEnCurso(null); }
  };

  const formatearPrecio = (p: number) => `$${p.toLocaleString('es-MX')}`;

  const agregarIngrediente = () => {
    const val = inputIngrediente.trim();
    if (val && !form.ingredientes.includes(val)) { setForm(p => ({ ...p, ingredientes: [...p.ingredientes, val] })); setInputIngrediente(''); }
  };

  // Lo que hay en el catálogo; "agotados" son los visibles con existencia 0
  // (stock_online = 0 no se puede pedir en línea)
  const stats = useMemo(() => ({
    total: productos.length,
    activos: productos.filter(p => p.activo).length,
    inactivos: productos.filter(p => !p.activo).length,
    agotados: productos.filter(p => p.activo && (p.stock_online || 0) === 0).length,
  }), [productos]);

  // Solo las categorías reales de la base (sin lista de respaldo inventada)
  const listaCategorias = categoriasAPI;
  const botonNuevo = <Boton icono={Plus} onClick={abrirCrear}>Nuevo producto</Boton>;
  const promosEditando = modoEdicion && productoEditando ? promosPorProducto[productoEditando] : undefined;
  // La carga falló y no hay nada que mostrar: ni cifras en 0 ni «No se encontraron productos»
  const sinCatalogo = !cargando && errorCarga !== null && productos.length === 0;

  return (
    <div className="space-y-6">
      {!incrustada && (
        <EncabezadoPagina
          titulo="Productos"
          subtitulo="Catálogo de la tienda en línea: precios, existencias y fotos."
          acciones={botonNuevo}
        />
      )}

      {/* Sin catálogo no hay nada que editar: basta el error de abajo */}
      {vistaCopia && !sinCatalogo && <Aviso tono="aviso">{TEXTO_COPIA}</Aviso>}

      {sinCatalogo ? (
        <Aviso
          tono="error"
          titulo="No se pudo cargar el catálogo"
          accion={<Boton variante="secundario" onClick={reintentar}>Reintentar</Boton>}
        >
          {errorCarga}
        </Aviso>
      ) : (
        <FranjaKpi
          etiqueta="Resumen del catálogo"
          cargando={cargando}
          cifras={[
            { etiqueta: 'Productos', valor: String(stats.total) },
            { etiqueta: 'Visibles en la tienda', valor: String(stats.activos) },
            { etiqueta: 'Ocultos', valor: String(stats.inactivos) },
            { etiqueta: 'Agotados', valor: String(stats.agotados), nota: 'Visibles con existencia en 0' },
          ]}
        />
      )}

      {/* Búsqueda y filtros */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1 lg:max-w-sm">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" aria-hidden="true" />
          <input type="text" placeholder="Buscar por nombre o descripción" aria-label="Buscar productos" value={busqueda}
            onChange={(e) => handleBusqueda(e.target.value)} className={`${campo()} h-9 w-full pl-9 pr-9`} />
          {busqueda && (
            <button type="button" onClick={() => handleBusqueda('')} aria-label="Limpiar búsqueda"
              className="absolute right-1 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-stone-400 hover:text-stone-700">
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select value={filtroCategoria} onChange={(e) => handleFiltroCategoria(parseInt(e.target.value))} aria-label="Filtrar por categoría"
            className={`${campo()} h-9 cursor-pointer`}>
            <option value={0}>Todas las categorías</option>
            {listaCategorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
          <Segmentado opciones={OPCIONES_ESTADO} valor={filtroEstado} alCambiar={handleFiltroEstado} etiqueta="Filtrar por estado" />
        </div>
        {incrustada && <div className="lg:ml-auto">{botonNuevo}</div>}
      </div>

      {/* Tabla */}
      {!sinCatalogo && <div className={clasesTabla.contenedor}>
        {cargando ? (
          <p className="px-4 py-12 text-center text-sm text-stone-500">Cargando productos…</p>
        ) : productosFiltrados.length === 0 ? (
          <EstadoVacio
            icono={Package}
            titulo="No se encontraron productos"
            descripcion={productos.length > 0 ? 'Prueba con otra búsqueda o filtro.' : 'Agrega el primer producto del catálogo.'}
          />
        ) : (
          <>
            <table className={clasesTabla.tabla}>
              <thead className={clasesTabla.cabecera}>
                <tr>
                  <th scope="col" className={clasesTabla.th}>Producto</th>
                  <th scope="col" className={`${clasesTabla.th} hidden md:table-cell`}>Categoría</th>
                  <th scope="col" className={clasesTabla.thNumero}>Precio</th>
                  <th scope="col" className={`${clasesTabla.thNumero} hidden md:table-cell`}>Existencia</th>
                  <th scope="col" className={`${clasesTabla.th} hidden lg:table-cell`}>Promociones</th>
                  <th scope="col" className={clasesTabla.th}>Estado</th>
                  {/* relative: el texto oculto (absoluto) queda dentro del scroll de la tabla y no ensancha la página */}
                  <th scope="col" className={`${clasesTabla.th} relative`}><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className={clasesTabla.cuerpo}>
                {productosPaginados.map(producto => {
                  const promos = promosPorProducto[producto.id] || [];
                  const stock = producto.stock_online || 0;
                  return (
                    <tr key={producto.id} className={clasesTabla.fila}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Miniatura url={producto.imagen_url} />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="max-w-[220px] truncate font-medium text-stone-900">{producto.nombre}</p>
                              {producto.es_nuevo && <Insignia>Nuevo</Insignia>}
                              {producto.popular && <Insignia>Popular</Insignia>}
                            </div>
                            <p className="max-w-[260px] truncate text-xs text-stone-500">{producto.descripcion}</p>
                          </div>
                        </div>
                      </td>
                      <td className={`${clasesTabla.td} hidden whitespace-nowrap md:table-cell`}>{producto.categoria}</td>
                      <td className={clasesTabla.tdNumero}>
                        <p className="font-medium text-stone-900">{formatearPrecio(producto.precio_chico)}</p>
                        {producto.precio_grande && <p className="text-xs text-stone-500">Grande {formatearPrecio(producto.precio_grande)}</p>}
                        {producto.opcion_temperatura && (
                          <p className="text-xs text-stone-500">
                            {producto.precio_frio_chico !== null ? `Fría ${formatearPrecio(producto.precio_frio_chico)}` : 'Fría o caliente'}
                          </p>
                        )}
                      </td>
                      <td className={`${clasesTabla.tdNumero} hidden md:table-cell`}>
                        {stock === 0 ? <Insignia tono="peligro">Agotado</Insignia>
                          : stock <= 5 ? <Insignia tono="aviso">Quedan {stock}</Insignia>
                          : stock}
                      </td>
                      <td className={`${clasesTabla.td} hidden lg:table-cell`}>
                        {promos.length > 0 ? (
                          <div className="flex max-w-[220px] flex-wrap gap-1">
                            {promos.map((pr, i) => <Insignia key={i}>{textoPromo(pr)}</Insignia>)}
                          </div>
                        ) : (
                          <span className="text-stone-400">—</span>
                        )}
                      </td>
                      <td className={clasesTabla.td}>
                        <Insignia tono={producto.activo ? 'positivo' : 'neutro'}>{producto.activo ? 'Visible' : 'Oculto'}</Insignia>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1" aria-busy={accionEnCurso === producto.id || undefined}>
                          {producto.es_nuevo && (
                            <button type="button" onClick={() => quitarNuevo(producto)} disabled={accionEnCurso !== null || vistaCopia}
                              className={`${BOTON_ICONO} disabled:pointer-events-none disabled:opacity-40`}
                              aria-label={`Quitar la etiqueta Nuevo de ${producto.nombre}`} title="Quitar la etiqueta Nuevo">
                              <Sparkles size={16} aria-hidden="true" />
                            </button>
                          )}
                          <button type="button" onClick={() => toggleEstado(producto)} disabled={accionEnCurso !== null || vistaCopia}
                            className={`${BOTON_ICONO} disabled:pointer-events-none disabled:opacity-40`}
                            aria-label={producto.activo ? `Ocultar ${producto.nombre}` : `Mostrar ${producto.nombre}`}
                            title={producto.activo ? 'Ocultar en la tienda' : 'Mostrar en la tienda'}>
                            {producto.activo ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                          </button>
                          <button type="button" onClick={() => abrirEditar(producto)} className={BOTON_ICONO}
                            aria-label={`Editar ${producto.nombre}`} title="Editar">
                            <Pencil size={16} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="flex flex-col gap-3 border-t border-stone-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-stone-500">
                Mostrando {productosPaginados.length} de {productosFiltrados.length} productos
              </p>
              {totalPaginas > 1 && (
                <nav aria-label="Páginas de productos" className="flex flex-wrap items-center gap-1">
                  <button type="button" onClick={() => setPaginaActual(p => Math.max(1, p - 1))} disabled={paginaActual === 1}
                    aria-label="Página anterior" className={`${BOTON_ICONO} disabled:pointer-events-none disabled:opacity-40`}>
                    <ChevronLeft size={16} aria-hidden="true" />
                  </button>
                  {Array.from({ length: totalPaginas }, (_, i) => i + 1).map(p => (
                    <button key={p} type="button" onClick={() => setPaginaActual(p)} aria-current={p === paginaActual ? 'page' : undefined}
                      className={`h-8 min-w-8 rounded-lg px-2 text-sm font-medium tabular-nums transition-colors ${p === paginaActual ? 'bg-acento/10 text-acento' : 'text-stone-600 hover:bg-stone-100'}`}>
                      {p}
                    </button>
                  ))}
                  <button type="button" onClick={() => setPaginaActual(p => Math.min(totalPaginas, p + 1))} disabled={paginaActual === totalPaginas}
                    aria-label="Página siguiente" className={`${BOTON_ICONO} disabled:pointer-events-none disabled:opacity-40`}>
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </nav>
              )}
            </div>
          </>
        )}
      </div>}

      {/* DIÁLOGO CREAR / EDITAR */}
      <Dialogo
        abierto={modalAbierto}
        alCerrar={() => setModalAbierto(false)}
        bloqueado={guardando}
        titulo={modoEdicion ? 'Editar producto' : 'Nuevo producto'}
        descripcion={modoEdicion ? 'Modifica los datos del producto.' : 'Completa los datos del producto.'}
        tamano="lg"
        pie={
          <>
            <Boton variante="secundario" onClick={() => setModalAbierto(false)} disabled={guardando}>Cancelar</Boton>
            <Boton onClick={guardarProducto} cargando={guardando} disabled={vistaCopia}>{modoEdicion ? 'Guardar cambios' : 'Crear producto'}</Boton>
          </>
        }
      >
        <div className="space-y-5">
          {vistaCopia && <Aviso tono="aviso">{TEXTO_COPIA}</Aviso>}
          {/* Promos activas del producto (solo en edición) */}
          {promosEditando && (
            <div className="rounded-lg border border-stone-200 bg-stone-50 p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-stone-900">Promociones activas</p>
                {rutaPromociones && <Link to={rutaPromociones} className={ENLACE_TEXTO}>Administrar en Promociones</Link>}
              </div>
              <ul className="space-y-1 text-sm text-stone-700">
                {promosEditando.map((pr, i) => (
                  <li key={i}>
                    {textoPromo(pr)}
                    {pr.detalle && <span className="text-stone-500"> · {pr.detalle}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Nombre */}
          <div>
            <label htmlFor="producto-nombre" className={ETIQUETA}>Nombre</label>
            <input id="producto-nombre" type="text" value={form.nombre}
              onChange={(e) => { setForm(p => ({ ...p, nombre: e.target.value })); if (erroresForm.nombre) setErroresForm(p => ({ ...p, nombre: undefined })); }}
              placeholder="Ej.: Pastel tres leches con durazno" aria-invalid={erroresForm.nombre ? true : undefined}
              className={`${campo(erroresForm.nombre)} h-9 w-full`} />
            <ErrorCampo mensaje={erroresForm.nombre} />
          </div>

          {/* Descripción */}
          <div>
            <label htmlFor="producto-descripcion" className={ETIQUETA}>Descripción</label>
            <textarea id="producto-descripcion" value={form.descripcion}
              onChange={(e) => { setForm(p => ({ ...p, descripcion: e.target.value })); if (erroresForm.descripcion) setErroresForm(p => ({ ...p, descripcion: undefined })); }}
              placeholder="Describe el producto" rows={3} aria-invalid={erroresForm.descripcion ? true : undefined}
              className={`${campo(erroresForm.descripcion)} w-full resize-none py-2`} />
            <ErrorCampo mensaje={erroresForm.descripcion} />
          </div>

          {/* Ingredientes */}
          <div>
            <label htmlFor="producto-ingrediente" className={ETIQUETA}>
              Ingredientes principales <span className={OPCIONAL}>({form.ingredientes.length} agregados)</span>
            </label>
            <div className="flex gap-2">
              <input id="producto-ingrediente" type="text" value={inputIngrediente} onChange={(e) => setInputIngrediente(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); agregarIngrediente(); } }}
                placeholder="Escribe uno y presiona Enter" className={`${campo()} h-9 min-w-0 flex-1`} />
              <Boton variante="secundario" icono={Plus} onClick={agregarIngrediente} disabled={!inputIngrediente.trim()}>Agregar</Boton>
            </div>
            {form.ingredientes.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-2">
                {form.ingredientes.map((ing, i) => (
                  <li key={i} className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-stone-50 py-1 pl-2.5 pr-1 text-sm text-stone-700">
                    {ing}
                    <button type="button" onClick={() => setForm(p => ({ ...p, ingredientes: p.ingredientes.filter((_, idx) => idx !== i) }))}
                      aria-label={`Quitar ${ing}`} className="inline-flex h-6 w-6 items-center justify-center rounded text-stone-400 hover:bg-stone-200 hover:text-stone-700">
                      <X size={14} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Categoría */}
          <div>
            <label htmlFor="producto-categoria" className={ETIQUETA}>Categoría</label>
            <select id="producto-categoria" value={form.categoria_id} onChange={(e) => {
              const catId = parseInt(e.target.value);
              setForm(p => ({ ...p, categoria_id: catId, tipo: '', sabor: '' }));
              if (erroresForm.categoria_id) setErroresForm(p => ({ ...p, categoria_id: undefined }));
              cargarOpcionesCategoria(catId);
            }}
              aria-invalid={erroresForm.categoria_id ? true : undefined}
              className={`${campo(erroresForm.categoria_id)} h-9 w-full cursor-pointer`}>
              <option value={0}>Seleccionar categoría</option>
              {listaCategorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
            <ErrorCampo mensaje={erroresForm.categoria_id} />
          </div>

          {/* Sabor + Tipo (dinámicos por categoría) */}
          {form.categoria_id > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Sabor */}
              <div>
                <label htmlFor="producto-sabor" className={ETIQUETA}>Sabor</label>
                {cargandoOpciones ? (
                  <p className="flex h-9 items-center text-sm text-stone-500">Cargando…</p>
                ) : (
                  <>
                    <select id="producto-sabor" value={form.sabor} onChange={(e) => { setForm(p => ({ ...p, sabor: e.target.value })); if (erroresForm.sabor) setErroresForm(p => ({ ...p, sabor: undefined })); }}
                      aria-invalid={erroresForm.sabor ? true : undefined}
                      className={`${campo(erroresForm.sabor)} h-9 w-full cursor-pointer`}>
                      <option value="">Seleccionar sabor</option>
                      {saboresCategoria.map(s => <option key={s.id} value={s.nombre}>{s.nombre}</option>)}
                    </select>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <button type="button" onClick={() => { setModalAgregarOpcion({ tipo: 'sabor' }); setNombreNuevaOpcion(''); }} className={ENLACE_TEXTO}>
                        <Plus size={12} aria-hidden="true" /> Agregar sabor
                      </button>
                      {form.sabor && saboresCategoria.find(s => s.nombre === form.sabor) && (
                        <>
                          <button type="button" onClick={() => { const op = saboresCategoria.find(s => s.nombre === form.sabor); if (op) { setModalAgregarOpcion({ tipo: 'sabor', editando: op }); setNombreNuevaOpcion(op.nombre); } }}
                            className={ENLACE_TEXTO}>
                            Editar
                          </button>
                          <button type="button" onClick={() => { const op = saboresCategoria.find(s => s.nombre === form.sabor); if (op && confirm(`¿Eliminar sabor "${op.nombre}"?`)) eliminarOpcion(op.id, 'sabor'); }}
                            className="text-xs font-medium text-red-700 hover:underline">
                            Eliminar
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
                <ErrorCampo mensaje={erroresForm.sabor} />
              </div>
              {/* Tipo */}
              <div>
                <label htmlFor="producto-tipo" className={ETIQUETA}>Tipo de producto</label>
                {cargandoOpciones ? (
                  <p className="flex h-9 items-center text-sm text-stone-500">Cargando…</p>
                ) : (
                  <>
                    <select id="producto-tipo" value={form.tipo} onChange={(e) => { setForm(p => ({ ...p, tipo: e.target.value })); if (erroresForm.tipo) setErroresForm(p => ({ ...p, tipo: undefined })); }}
                      aria-invalid={erroresForm.tipo ? true : undefined}
                      className={`${campo(erroresForm.tipo)} h-9 w-full cursor-pointer`}>
                      <option value="">Seleccionar tipo</option>
                      {tiposCategoria.map(t => <option key={t.id} value={t.nombre}>{t.nombre}</option>)}
                    </select>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <button type="button" onClick={() => { setModalAgregarOpcion({ tipo: 'tipo' }); setNombreNuevaOpcion(''); }} className={ENLACE_TEXTO}>
                        <Plus size={12} aria-hidden="true" /> Agregar tipo
                      </button>
                      {form.tipo && tiposCategoria.find(t => t.nombre === form.tipo) && (
                        <>
                          <button type="button" onClick={() => { const op = tiposCategoria.find(t => t.nombre === form.tipo); if (op) { setModalAgregarOpcion({ tipo: 'tipo', editando: op }); setNombreNuevaOpcion(op.nombre); } }}
                            className={ENLACE_TEXTO}>
                            Editar
                          </button>
                          <button type="button" onClick={() => { const op = tiposCategoria.find(t => t.nombre === form.tipo); if (op && confirm(`¿Eliminar tipo "${op.nombre}"?`)) eliminarOpcion(op.id, 'tipo'); }}
                            className="text-xs font-medium text-red-700 hover:underline">
                            Eliminar
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
                <ErrorCampo mensaje={erroresForm.tipo} />
              </div>
            </div>
          )}

          {/* Precios */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="producto-precio-chico" className={ETIQUETA}>{preciosDistintos ? 'Precio caliente (chico o único)' : 'Precio chico o único'}</label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-stone-400" aria-hidden="true">$</span>
                <input id="producto-precio-chico" type="number" value={form.precio_chico || ''}
                  onChange={(e) => { setForm(p => ({ ...p, precio_chico: parseFloat(e.target.value) || 0 })); if (erroresForm.precio_chico) setErroresForm(p => ({ ...p, precio_chico: undefined })); }}
                  placeholder="0.00" min={0} step={5} aria-invalid={erroresForm.precio_chico ? true : undefined}
                  className={`${campo(erroresForm.precio_chico)} h-9 w-full pl-7 tabular-nums`} />
              </div>
              <ErrorCampo mensaje={erroresForm.precio_chico} />
            </div>
            <div>
              <label htmlFor="producto-precio-grande" className={ETIQUETA}>{preciosDistintos ? 'Precio caliente grande' : 'Precio grande'} <span className={OPCIONAL}>(opcional)</span></label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-stone-400" aria-hidden="true">$</span>
                <input id="producto-precio-grande" type="number" value={form.precio_grande ?? ''}
                  onChange={(e) => { setForm(p => ({ ...p, precio_grande: e.target.value === '' ? null : parseFloat(e.target.value) || 0 })); if (erroresForm.precio_grande) setErroresForm(p => ({ ...p, precio_grande: undefined })); }}
                  placeholder="Vacío si no aplica" min={0} step={5} aria-invalid={erroresForm.precio_grande ? true : undefined}
                  className={`${campo(erroresForm.precio_grande)} h-9 w-full pl-7 tabular-nums`} />
              </div>
              <ErrorCampo mensaje={erroresForm.precio_grande} />
            </div>
          </div>

          {/* Bebida fría o caliente: en categorías de bebidas (o si ya la tiene) */}
          {mostrarTemperatura && (
            <fieldset className="space-y-3 rounded-lg border border-stone-200 p-4">
              <legend className="px-1 text-sm font-medium text-stone-700">Bebida fría o caliente</legend>
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" checked={form.opcion_temperatura}
                  onChange={(e) => { const activa = e.target.checked; setForm(p => ({ ...p, opcion_temperatura: activa, mismo_precio_temperatura: true, precio_frio_chico: null, precio_frio_grande: null })); setErroresForm(p => ({ ...p, precio_frio_chico: undefined, precio_frio_grande: undefined })); }}
                  className="mt-0.5 h-4 w-4 rounded border-stone-300 accent-acento" />
                <span className="text-sm text-stone-800">
                  El cliente elige si la quiere fría o caliente
                  <span className="block text-xs text-stone-500">Se vende como un solo producto; al pedir, el cliente escoge.</span>
                </span>
              </label>
              {form.opcion_temperatura && (
                <label className="flex cursor-pointer items-start gap-3">
                  <input type="checkbox" checked={form.mismo_precio_temperatura}
                    onChange={(e) => { const mismo = e.target.checked; setForm(p => ({ ...p, mismo_precio_temperatura: mismo, precio_frio_chico: mismo ? null : p.precio_frio_chico, precio_frio_grande: mismo ? null : p.precio_frio_grande })); setErroresForm(p => ({ ...p, precio_frio_chico: undefined, precio_frio_grande: undefined })); }}
                    className="mt-0.5 h-4 w-4 rounded border-stone-300 accent-acento" />
                  <span className="text-sm text-stone-800">
                    Mismo precio fría y caliente
                    <span className="block text-xs text-stone-500">Desactívalo para poner un precio distinto a la fría.</span>
                  </span>
                </label>
              )}
              {preciosDistintos && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="producto-precio-frio" className={ETIQUETA}>Precio fría (chico o único)</label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-stone-400" aria-hidden="true">$</span>
                      <input id="producto-precio-frio" type="number" value={form.precio_frio_chico ?? ''}
                        onChange={(e) => { setForm(p => ({ ...p, precio_frio_chico: e.target.value === '' ? null : parseFloat(e.target.value) || 0 })); if (erroresForm.precio_frio_chico) setErroresForm(p => ({ ...p, precio_frio_chico: undefined })); }}
                        placeholder="0.00" min={0} step={5} aria-invalid={erroresForm.precio_frio_chico ? true : undefined}
                        className={`${campo(erroresForm.precio_frio_chico)} h-9 w-full pl-7 tabular-nums`} />
                    </div>
                    <ErrorCampo mensaje={erroresForm.precio_frio_chico} />
                  </div>
                  {form.precio_grande !== null && (
                    <div>
                      <label htmlFor="producto-precio-frio-grande" className={ETIQUETA}>Precio fría grande</label>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-stone-400" aria-hidden="true">$</span>
                        <input id="producto-precio-frio-grande" type="number" value={form.precio_frio_grande ?? ''}
                          onChange={(e) => { setForm(p => ({ ...p, precio_frio_grande: e.target.value === '' ? null : parseFloat(e.target.value) || 0 })); if (erroresForm.precio_frio_grande) setErroresForm(p => ({ ...p, precio_frio_grande: undefined })); }}
                          placeholder="0.00" min={0} step={5} aria-invalid={erroresForm.precio_frio_grande ? true : undefined}
                          className={`${campo(erroresForm.precio_frio_grande)} h-9 w-full pl-7 tabular-nums`} />
                      </div>
                      <ErrorCampo mensaje={erroresForm.precio_frio_grande} />
                    </div>
                  )}
                </div>
              )}
            </fieldset>
          )}

          {/* Existencia (solo al crear) + tamaño automático */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {!modoEdicion && (
              <div>
                <label htmlFor="producto-stock" className={ETIQUETA}>Existencia para venta en línea</label>
                <input id="producto-stock" type="number" value={form.stock_online} onChange={(e) => setForm(p => ({ ...p, stock_online: Math.min(9999, Math.max(0, parseInt(e.target.value) || 0)) }))}
                  min={0} max={9999} aria-describedby="producto-stock-ayuda" className={`${campo()} h-9 w-full tabular-nums`} />
                <p id="producto-stock-ayuda" className="mt-1 text-xs text-stone-500">Con 0 el producto aparece agotado y no se puede pedir en línea.</p>
              </div>
            )}
            <div>
              <p className={ETIQUETA}>Tamaño</p>
              <p className="flex h-9 items-center text-sm text-stone-700">
                {form.precio_grande ? 'Chico y grande' : 'Único'}
                <span className="ml-1 text-stone-500">(según los precios)</span>
              </p>
            </div>
            {modoEdicion && (
              <div>
                <p className={ETIQUETA}>Existencia</p>
                <p className="flex min-h-9 items-center text-sm text-stone-500">Se ajusta en la pestaña Existencias.</p>
              </div>
            )}
          </div>

          {/* Imagen */}
          <div>
            <p className={ETIQUETA}>Imagen del producto</p>
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg border border-stone-200 bg-stone-50">
                {form.imagen_url ? (
                  <img src={form.imagen_url || undefined} alt="Vista previa de la imagen" className="h-full w-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                ) : (
                  <ImageIcon size={24} className="text-stone-400" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 focus-within:ring-2 focus-within:ring-acento">
                  <ImageIcon size={16} aria-hidden="true" />
                  {subiendoImagen ? 'Subiendo…' : form.imagen_url ? 'Cambiar imagen' : 'Seleccionar imagen'}
                  <input type="file" accept="image/*" className="sr-only" disabled={subiendoImagen}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const url = await subirImagen(file);
                      if (url) setForm(p => ({ ...p, imagen_url: url }));
                      else mostrarToast('Error al subir imagen', 'error');
                    }} />
                </label>
                {form.imagen_url && <p className="mt-1.5 text-xs text-oliva-700">Imagen cargada</p>}
              </div>
            </div>
          </div>

          {/* Galería de imágenes */}
          <div>
            <p className={ETIQUETA}>
              Galería de imágenes <span className={OPCIONAL}>({form.imagenes.length} de 7, opcional)</span>
            </p>
            <div className="grid grid-cols-4 gap-2">
              {form.imagenes.map((img, idx) => (
                <div key={idx} className="relative aspect-square w-full overflow-hidden rounded-lg border border-stone-200 bg-stone-100">
                  <img src={img.url} alt={`Imagen ${idx + 1} de la galería`} className="h-full w-full object-cover" />
                  <button type="button" onClick={() => eliminarImagenGaleria(idx)} aria-label={`Quitar la imagen ${idx + 1}`}
                    className="absolute right-1 top-1 inline-flex h-7 w-7 items-center justify-center rounded-md border border-stone-200 bg-white/90 text-stone-700 hover:bg-white hover:text-red-700">
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
              ))}
              {form.imagenes.length < 7 && (
                <label className="flex aspect-square w-full cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-stone-300 text-stone-500 transition-colors hover:border-stone-400 hover:bg-stone-50 focus-within:ring-2 focus-within:ring-acento">
                  {subiendoGaleria ? (
                    <LoaderCircle size={20} className="animate-spin" aria-label="Subiendo imagen" />
                  ) : (
                    <>
                      <Plus size={20} aria-hidden="true" />
                      <span className="mt-1 text-xs">Agregar</span>
                    </>
                  )}
                  <input type="file" accept="image/*" className="sr-only" disabled={subiendoGaleria}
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

          {/* Opciones: al crear, la etiqueta «Nuevo» (el alta siempre nace
              visible); al editar, la visibilidad. «Popular» ya no se marca a
              mano: el servidor lo recalcula cada hora con las ventas. */}
          <fieldset className="space-y-2">
            <legend className={ETIQUETA}>Opciones</legend>
            {modoEdicion ? (
              <label className="flex cursor-pointer items-center gap-2 text-sm text-stone-700">
                <input type="checkbox" checked={form.activo} onChange={() => setForm(p => ({ ...p, activo: !p.activo }))}
                  className="h-4 w-4 rounded border-stone-300 accent-acento" />
                Visible en la tienda
              </label>
            ) : (
              <div>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-stone-700">
                  <input type="checkbox" checked={form.marcar_nuevo} onChange={() => setForm(p => ({ ...p, marcar_nuevo: !p.marcar_nuevo }))}
                    className="h-4 w-4 rounded border-stone-300 accent-acento" />
                  Marcar como producto nuevo
                </label>
                {form.marcar_nuevo && (
                  <p className="ml-6 mt-1 text-xs text-stone-500">Muestra la etiqueta «Nuevo» junto al producto hasta que la quites desde la tabla.</p>
                )}
              </div>
            )}
          </fieldset>

          {/* Enlace a promociones (solo en edición, y no en empleado) */}
          {modoEdicion && rutaPromociones && (
            <p className="border-t border-stone-200 pt-4 text-sm text-stone-500">
              Las ofertas relámpago, de temporada y los destacados se crean en{' '}
              <Link to={rutaPromociones} className="font-medium text-acento hover:underline">Promociones</Link>.
            </p>
          )}
        </div>
      </Dialogo>

      {/* DIÁLOGO AGREGAR / EDITAR OPCIÓN */}
      <Dialogo
        abierto={modalAgregarOpcion !== null}
        alCerrar={() => { setModalAgregarOpcion(null); setNombreNuevaOpcion(''); }}
        titulo={modalAgregarOpcion
          ? `${modalAgregarOpcion.editando ? 'Editar' : 'Agregar'} ${modalAgregarOpcion.tipo === 'tipo' ? 'tipo de producto' : 'sabor'}`
          : ''}
        descripcion={`Categoría: ${listaCategorias.find(c => c.id === form.categoria_id)?.nombre ?? ''}`}
        tamano="sm"
        pie={
          <>
            <Boton variante="secundario" onClick={() => { setModalAgregarOpcion(null); setNombreNuevaOpcion(''); }}>Cancelar</Boton>
            <Boton onClick={agregarOpcion} disabled={!nombreNuevaOpcion.trim() || vistaCopia}>
              {modalAgregarOpcion?.editando ? 'Guardar' : 'Agregar'}
            </Boton>
          </>
        }
      >
        <label htmlFor="producto-opcion" className={ETIQUETA}>Nombre</label>
        <input id="producto-opcion" type="text" value={nombreNuevaOpcion} onChange={(e) => setNombreNuevaOpcion(e.target.value)}
          placeholder={`Nombre del ${modalAgregarOpcion?.tipo === 'tipo' ? 'tipo' : 'sabor'}`}
          onKeyDown={(e) => { if (e.key === 'Enter') agregarOpcion(); }}
          className={`${campo()} h-9 w-full`} />
      </Dialogo>

      {toast && (
        <Aviso flotante tono={toast.tipo === 'exito' ? 'exito' : 'error'} alCerrar={() => setToast(null)}>
          {toast.mensaje}
        </Aviso>
      )}
    </div>
  );
};

export default GestionProductos;
