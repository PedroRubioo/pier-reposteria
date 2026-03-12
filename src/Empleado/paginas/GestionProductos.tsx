import React, { useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus, Search, Edit3, Trash2, X, Eye, EyeOff, AlertTriangle, Check,
  Image as ImageIcon, Package, Star, DollarSign, Tag,
  ChevronLeft, ChevronRight, Sparkles, Zap, Leaf, TrendingUp, Megaphone, Info
} from 'lucide-react';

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
}

interface PromoActiva {
  tipo: 'nuevo' | 'relampago' | 'temporada' | 'destacado' | 'banner';
  label: string;
  detalle: string;
}

interface FormProducto {
  nombre: string;
  descripcion: string;
  categoria_id: number;
  precio_chico: number;
  precio_grande: number | null;
  imagen_url: string;
  sabor: string;
  tamano: string;
  tipo: string;
  popular: boolean;
  activo: boolean;
  marcar_nuevo: boolean;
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
const SABORES = ['Chocolate', 'Vainilla', 'Frutas', 'Café', 'Nuez'];
const TAMANOS = ['Chico', 'Grande', 'Único'];
const TIPOS = ['Tres Leches', 'Tradicional', 'Especial'];

// ============================================
// PROMOS MOCK (simula datos de GestionPromociones)
// En producción esto vendría de la BD
// ============================================
const PROMOS_POR_PRODUCTO: Record<number, PromoActiva[]> = {
  1: [{ tipo: 'destacado', label: 'Más vendido', detalle: 'Sin expiración' }],
  2: [{ tipo: 'destacado', label: 'Popular', detalle: 'Sin expiración' }],
  5: [{ tipo: 'nuevo', label: 'Nuevo', detalle: '4 días restantes' }],
  6: [{ tipo: 'temporada', label: 'Primavera 2026', detalle: 'Hasta 31 may 2026' }],
  8: [{ tipo: 'relampago', label: '-33%', detalle: '$120 (era $180)' }],
};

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
const productosMock: Producto[] = [
  { id: 1, nombre: 'Pastel de Zanahoria', descripcion: 'Delicioso pastel con nueces y cobertura de queso crema', categoria_id: 1, categoria: 'Pasteles', precio_chico: 225, precio_grande: 380, imagen_url: '/productos/zanahoria.jpg', sabor: 'Nuez', tamano: 'Chico', tipo: 'Tradicional', popular: true, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-01T10:00:00', updated_at: '2026-02-20T14:00:00', rating: 5, reviews: 24 },
  { id: 2, nombre: 'Tres Leches con Durazno y Nuez', descripcion: 'Clásico tres leches bañado en mezcla perfecta de leches', categoria_id: 1, categoria: 'Pasteles', precio_chico: 235, precio_grande: 400, imagen_url: '/productos/tresleches.jpg', sabor: 'Frutas', tamano: 'Chico', tipo: 'Tres Leches', popular: true, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-01T10:05:00', updated_at: '2026-02-18T09:00:00', rating: 5, reviews: 42 },
  { id: 3, nombre: 'Tres Leches con Fresas', descripcion: 'Tres leches con fresas frescas y cobertura de yogurt', categoria_id: 1, categoria: 'Pasteles', precio_chico: 235, precio_grande: 400, imagen_url: '/productos/treslechesfresa.jpg', sabor: 'Frutas', tamano: 'Chico', tipo: 'Tres Leches', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-01T10:10:00', updated_at: '2026-01-15T11:00:00', rating: 5, reviews: 38 },
  { id: 4, nombre: 'Tres Leches Chocolate y Almendras', descripcion: 'Tres leches con chocolate y almendras crujientes', categoria_id: 1, categoria: 'Pasteles', precio_chico: 235, precio_grande: 400, imagen_url: '/productos/tresleschoco.jpg', sabor: 'Chocolate', tamano: 'Chico', tipo: 'Tres Leches', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-01T10:15:00', updated_at: '2026-01-20T16:00:00', rating: 5, reviews: 35 },
  { id: 5, nombre: 'Pastel Doble Chocolate', descripcion: 'Para los amantes del chocolate intenso', categoria_id: 1, categoria: 'Pasteles', precio_chico: 245, precio_grande: 420, imagen_url: '/productos/doblechoco.jpg', sabor: 'Chocolate', tamano: 'Chico', tipo: 'Tradicional', popular: true, activo: true, es_nuevo: true, fecha_nuevo_expira: '2026-03-10T10:00:00', created_at: '2025-10-01T10:20:00', updated_at: '2026-02-10T08:30:00', rating: 5, reviews: 29 },
  { id: 6, nombre: 'Pastel Alemán', descripcion: 'Clásico pastel alemán de chocolate con coco', categoria_id: 1, categoria: 'Pasteles', precio_chico: 255, precio_grande: 430, imagen_url: '/productos/aleman.jpg', sabor: 'Chocolate', tamano: 'Chico', tipo: 'Tradicional', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-02T10:00:00', updated_at: '2026-02-05T10:00:00', rating: 5, reviews: 31 },
  { id: 7, nombre: 'Pastel Choco Avellana', descripcion: 'Chocolate con crema de avellana', categoria_id: 1, categoria: 'Pasteles', precio_chico: 280, precio_grande: 460, imagen_url: '/productos/chocoavellana.jpg', sabor: 'Chocolate', tamano: 'Chico', tipo: 'Especial', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-02T10:05:00', updated_at: '2026-01-28T14:00:00', rating: 5, reviews: 27 },
  { id: 8, nombre: 'Pastel Fresas con Crema', descripcion: 'Suave bizcocho con fresas naturales', categoria_id: 1, categoria: 'Pasteles', precio_chico: 225, precio_grande: 380, imagen_url: '/productos/fresascrema.jpg', sabor: 'Frutas', tamano: 'Chico', tipo: 'Tradicional', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-02T10:10:00', updated_at: '2026-02-12T09:30:00', rating: 5, reviews: 33 },
  { id: 9, nombre: 'Pastel Queso con Zarzamora', descripcion: 'Cremoso pastel de queso con zarzamoras', categoria_id: 1, categoria: 'Pasteles', precio_chico: 225, precio_grande: 380, imagen_url: '/productos/quesozarza.jpg', sabor: 'Frutas', tamano: 'Chico', tipo: 'Tradicional', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-02T10:15:00', updated_at: '2026-01-30T11:00:00', rating: 5, reviews: 22 },
  { id: 10, nombre: 'Pastel Cajetoso', descripcion: 'Delicioso pastel bañado en cajeta', categoria_id: 1, categoria: 'Pasteles', precio_chico: 225, precio_grande: 380, imagen_url: '/productos/cajetoso.jpg', sabor: 'Café', tamano: 'Chico', tipo: 'Tradicional', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-02T10:20:00', updated_at: '2026-02-01T13:00:00', rating: 5, reviews: 26 },
  { id: 11, nombre: 'Cheesecake Tortuga', descripcion: 'Con caramelo, chocolate y nuez', categoria_id: 2, categoria: 'Cheesecakes', precio_chico: 430, precio_grande: null, imagen_url: '/productos/cstortuga.jpg', sabor: 'Chocolate', tamano: 'Único', tipo: 'Especial', popular: true, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-03T10:00:00', updated_at: '2026-02-22T10:00:00', rating: 5, reviews: 41 },
  { id: 12, nombre: 'Cheesecake Oreo', descripcion: 'Cremoso con galleta Oreo', categoria_id: 2, categoria: 'Cheesecakes', precio_chico: 430, precio_grande: null, imagen_url: '/productos/csoreo.jpg', sabor: 'Chocolate', tamano: 'Único', tipo: 'Especial', popular: true, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-03T10:05:00', updated_at: '2026-02-22T10:05:00', rating: 5, reviews: 45 },
  { id: 13, nombre: 'Cheesecake Zarzamora', descripcion: 'Con salsa de zarzamora natural', categoria_id: 2, categoria: 'Cheesecakes', precio_chico: 430, precio_grande: null, imagen_url: '/productos/cszarza.jpg', sabor: 'Frutas', tamano: 'Único', tipo: 'Tradicional', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-03T10:10:00', updated_at: '2026-01-18T10:00:00', rating: 5, reviews: 28 },
  { id: 14, nombre: 'Cheesecake Fresa', descripcion: 'Con fresas frescas', categoria_id: 2, categoria: 'Cheesecakes', precio_chico: 430, precio_grande: null, imagen_url: '/productos/csfresa.jpg', sabor: 'Frutas', tamano: 'Único', tipo: 'Tradicional', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-03T10:15:00', updated_at: '2026-01-22T10:00:00', rating: 5, reviews: 32 },
  { id: 15, nombre: 'Cheesecake Ferrero-Nutella', descripcion: 'Con Nutella y Ferrero Rocher', categoria_id: 2, categoria: 'Cheesecakes', precio_chico: 490, precio_grande: null, imagen_url: '/productos/csferrero.jpg', sabor: 'Chocolate', tamano: 'Único', tipo: 'Especial', popular: true, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-03T10:20:00', updated_at: '2026-02-20T10:00:00', rating: 5, reviews: 38 },
  { id: 16, nombre: 'Cheesecake Snickers', descripcion: 'Con caramelo, cacahuate y chocolate', categoria_id: 2, categoria: 'Cheesecakes', precio_chico: 490, precio_grande: null, imagen_url: '/productos/cssnickers.jpg', sabor: 'Chocolate', tamano: 'Único', tipo: 'Especial', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-03T10:25:00', updated_at: '2026-02-08T10:00:00', rating: 5, reviews: 29 },
  { id: 17, nombre: 'Pay de Queso con Piña y Nuez', descripcion: 'Cremoso pay con piña caramelizada', categoria_id: 3, categoria: 'Pays', precio_chico: 400, precio_grande: null, imagen_url: '/productos/paypina.jpg', sabor: 'Frutas', tamano: 'Único', tipo: 'Tradicional', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-04T10:00:00', updated_at: '2026-01-10T10:00:00', rating: 5, reviews: 24 },
  { id: 18, nombre: 'Pay de Queso con Plátano', descripcion: 'Con plátano fresco y caramelo', categoria_id: 3, categoria: 'Pays', precio_chico: 400, precio_grande: null, imagen_url: '/productos/payplatano.jpg', sabor: 'Frutas', tamano: 'Único', tipo: 'Tradicional', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-04T10:05:00', updated_at: '2026-01-12T10:00:00', rating: 5, reviews: 21 },
  { id: 19, nombre: 'Pay de Queso con Manzana', descripcion: 'Con manzana caramelizada y canela', categoria_id: 3, categoria: 'Pays', precio_chico: 400, precio_grande: null, imagen_url: '/productos/paymanzana.jpg', sabor: 'Frutas', tamano: 'Único', tipo: 'Tradicional', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-04T10:10:00', updated_at: '2026-01-14T10:00:00', rating: 5, reviews: 26 },
  { id: 20, nombre: 'Chocoflan', descripcion: 'Flan y pastel de chocolate en uno', categoria_id: 4, categoria: 'Postres', precio_chico: 225, precio_grande: 380, imagen_url: '/productos/chocoflan.jpg', sabor: 'Chocolate', tamano: 'Chico', tipo: 'Especial', popular: true, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-05T10:00:00', updated_at: '2026-02-25T10:00:00', rating: 5, reviews: 47 },
  { id: 21, nombre: 'Flan Napolitano', descripcion: 'Tradicional flan cremoso', categoria_id: 4, categoria: 'Postres', precio_chico: 225, precio_grande: 380, imagen_url: '/productos/flan.jpg', sabor: 'Vainilla', tamano: 'Chico', tipo: 'Tradicional', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-05T10:05:00', updated_at: '2026-02-15T10:00:00', rating: 5, reviews: 35 },
  { id: 22, nombre: 'Mostachón Fresa y Durazno', descripcion: 'Merengue crujiente con frutas', categoria_id: 4, categoria: 'Postres', precio_chico: 430, precio_grande: null, imagen_url: '/productos/mostachon.jpg', sabor: 'Frutas', tamano: 'Único', tipo: 'Especial', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-05T10:10:00', updated_at: '2026-02-10T10:00:00', rating: 5, reviews: 23 },
  { id: 23, nombre: 'Mostachón con Blueberries', descripcion: 'Merengue con arándanos frescos', categoria_id: 4, categoria: 'Postres', precio_chico: 460, precio_grande: null, imagen_url: '/productos/mostachonblue.jpg', sabor: 'Frutas', tamano: 'Único', tipo: 'Especial', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-05T10:15:00', updated_at: '2026-02-08T10:00:00', rating: 5, reviews: 19 },
  { id: 24, nombre: 'Americano', descripcion: 'Café americano de grano seleccionado', categoria_id: 5, categoria: 'Cafetería', precio_chico: 30, precio_grande: null, imagen_url: '/productos/americano.jpg', sabor: 'Café', tamano: 'Único', tipo: 'Tradicional', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-06T10:00:00', updated_at: '2026-02-20T10:00:00', rating: 5, reviews: 56 },
  { id: 25, nombre: 'Capuccino Tradicional', descripcion: 'Espresso con leche espumada', categoria_id: 5, categoria: 'Cafetería', precio_chico: 50, precio_grande: null, imagen_url: '/productos/capuccino.jpg', sabor: 'Café', tamano: 'Único', tipo: 'Tradicional', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-06T10:05:00', updated_at: '2026-02-18T10:00:00', rating: 5, reviews: 42 },
  { id: 26, nombre: 'Latte Vainilla', descripcion: 'Café latte con esencia de vainilla', categoria_id: 5, categoria: 'Cafetería', precio_chico: 60, precio_grande: null, imagen_url: '/productos/lattevainilla.jpg', sabor: 'Vainilla', tamano: 'Único', tipo: 'Especial', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-06T10:10:00', updated_at: '2026-02-15T10:00:00', rating: 5, reviews: 38 },
  { id: 27, nombre: 'Frappe Moka', descripcion: 'Frappe de moka con espresso', categoria_id: 5, categoria: 'Cafetería', precio_chico: 70, precio_grande: null, imagen_url: '/productos/frappemoka.jpg', sabor: 'Chocolate', tamano: 'Único', tipo: 'Especial', popular: true, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-06T10:15:00', updated_at: '2026-02-22T10:00:00', rating: 5, reviews: 44 },
  { id: 28, nombre: 'Frappe Oreo', descripcion: 'Frappe cremoso con galleta Oreo', categoria_id: 5, categoria: 'Cafetería', precio_chico: 70, precio_grande: null, imagen_url: '/productos/frappeoreo.jpg', sabor: 'Chocolate', tamano: 'Único', tipo: 'Especial', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-06T10:20:00', updated_at: '2026-02-19T10:00:00', rating: 5, reviews: 39 },
  { id: 29, nombre: 'Chocolate Oaxaca', descripcion: 'Chocolate caliente tradicional', categoria_id: 5, categoria: 'Cafetería', precio_chico: 60, precio_grande: null, imagen_url: '/productos/chocolateoaxaca.jpg', sabor: 'Chocolate', tamano: 'Único', tipo: 'Tradicional', popular: false, activo: true, es_nuevo: false, fecha_nuevo_expira: null, created_at: '2025-10-06T10:25:00', updated_at: '2026-02-14T10:00:00', rating: 5, reviews: 31 },
];

const formVacio: FormProducto = {
  nombre: '', descripcion: '', categoria_id: 0, precio_chico: 0, precio_grande: null,
  imagen_url: '', sabor: '', tamano: '', tipo: '', popular: false, activo: true, marcar_nuevo: true,
};

const PRODUCTOS_POR_PAGINA = 10;

// ============================================
// COMPONENTE
// ============================================
const GestionProductos: React.FC = () => {
  const [productos, setProductos] = useState<Producto[]>(productosMock);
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
    if (!form.tamano) err.tamano = 'Selecciona un tamaño';
    if (!form.tipo) err.tipo = 'Selecciona un tipo';
    setErroresForm(err); return Object.keys(err).length === 0;
  };

  const abrirCrear = () => {
    setForm(formVacio); setErroresForm({}); setModoEdicion(false); setProductoEditando(null); setModalAbierto(true);
  };

  const abrirEditar = (p: Producto) => {
    setForm({
      nombre: p.nombre, descripcion: p.descripcion, categoria_id: p.categoria_id,
      precio_chico: p.precio_chico, precio_grande: p.precio_grande, imagen_url: p.imagen_url,
      sabor: p.sabor, tamano: p.tamano, tipo: p.tipo, popular: p.popular, activo: p.activo,
      marcar_nuevo: false,
    });
    setErroresForm({}); setModoEdicion(true); setProductoEditando(p.id); setModalAbierto(true);
  };

  const guardarProducto = () => {
    if (!validarForm()) return;
    const ahora = new Date().toISOString();
    const catNombre = CATEGORIAS.find(c => c.id === form.categoria_id)?.nombre || '';

    if (modoEdicion && productoEditando) {
      setProductos(prev => prev.map(p => p.id === productoEditando ? {
        ...p, nombre: form.nombre.trim(), descripcion: form.descripcion.trim(), categoria_id: form.categoria_id,
        categoria: catNombre, precio_chico: form.precio_chico, precio_grande: form.precio_grande,
        imagen_url: form.imagen_url, sabor: form.sabor, tamano: form.tamano, tipo: form.tipo,
        popular: form.popular, activo: form.activo, updated_at: ahora,
      } : p));
      mostrarToast(`Producto "${form.nombre.trim()}" actualizado`, 'exito');
    } else {
      const expNuevo = new Date(); expNuevo.setDate(expNuevo.getDate() + 14);
      const nuevo: Producto = {
        id: Math.max(...productos.map(p => p.id), 0) + 1,
        nombre: form.nombre.trim(), descripcion: form.descripcion.trim(), categoria_id: form.categoria_id,
        categoria: catNombre, precio_chico: form.precio_chico, precio_grande: form.precio_grande,
        imagen_url: form.imagen_url || '/productos/placeholder.jpg', sabor: form.sabor, tamano: form.tamano,
        tipo: form.tipo, popular: form.popular, activo: form.activo,
        es_nuevo: form.marcar_nuevo, fecha_nuevo_expira: form.marcar_nuevo ? expNuevo.toISOString() : null,
        created_at: ahora, updated_at: ahora, rating: 0, reviews: 0,
      };
      setProductos(prev => [...prev, nuevo]);
      const msg = form.marcar_nuevo
        ? `Producto "${form.nombre.trim()}" creado con badge "Nuevo" por 14 días`
        : `Producto "${form.nombre.trim()}" creado`;
      mostrarToast(msg, 'exito');
    }
    setModalAbierto(false);
  };

  const confirmarEliminar = (p: Producto) => { setProductoEliminar(p); setModalEliminar(true); };
  const eliminarProducto = () => {
    if (!productoEliminar) return;
    setProductos(prev => prev.filter(p => p.id !== productoEliminar.id));
    mostrarToast(`Producto "${productoEliminar.nombre}" eliminado`, 'exito');
    setModalEliminar(false); setProductoEliminar(null);
  };
  const toggleEstado = (id: number) => {
    setProductos(prev => prev.map(p => p.id === id ? { ...p, activo: !p.activo, updated_at: new Date().toISOString() } : p));
    const p = productos.find(p => p.id === id);
    if (p) mostrarToast(`"${p.nombre}" ${p.activo ? 'desactivado' : 'activado'}`, 'exito');
  };
  const quitarNuevo = (id: number) => {
    setProductos(prev => prev.map(p => p.id === id ? { ...p, es_nuevo: false, fecha_nuevo_expira: null } : p));
    mostrarToast('Badge "Nuevo" removido', 'exito');
  };

  const formatearPrecio = (p: number) => `$${p.toLocaleString('es-MX')}`;
  const formatearFecha = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
  const diasRestantes = (f: string) => Math.max(0, Math.ceil((new Date(f).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));

  const stats = useMemo(() => ({
    total: productos.length, activos: productos.filter(p => p.activo).length,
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
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Package, bg: 'bg-pier-verde/10', color: 'text-pier-verde', val: stats.total, label: 'Total' },
          { icon: Eye, bg: 'bg-green-50', color: 'text-green-600', val: stats.activos, label: 'Activos' },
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
            {CATEGORIAS.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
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
                    <th className="text-center px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden lg:table-cell">Promos</th>
                    <th className="text-center px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Estado</th>
                    <th className="text-right px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {productosPaginados.map(producto => {
                    const promos = PROMOS_POR_PRODUCTO[producto.id] || [];
                    return (
                      <tr key={producto.id} className="hover:bg-pier-arena/20 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 relative">
                              <img src={producto.imagen_url} alt={producto.nombre} className="w-full h-full object-cover"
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
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setModalAbierto(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div>
                <h3 className="text-lg font-bold text-gray-800">{modoEdicion ? 'Editar Producto' : 'Nuevo Producto'}</h3>
                <p className="text-xs text-gray-500 mt-0.5">{modoEdicion ? 'Modifica los datos del producto' : 'Completa todos los campos obligatorios'}</p>
              </div>
              <button onClick={() => setModalAbierto(false)} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"><X size={18} /></button>
            </div>

            <div className="px-6 py-5 space-y-5 overflow-y-auto flex-1">
              {/* Promos activas del producto (solo en edición) */}
              {modoEdicion && productoEditando && PROMOS_POR_PRODUCTO[productoEditando] && (
                <div className="p-4 bg-pier-arena/30 rounded-xl border border-pier-dorado/20">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-gray-700">Promociones activas</p>
                    <Link to="/empleado/promociones" className="text-xs text-pier-verde hover:text-pier-verde-oscuro font-medium">
                      Gestionar en Promociones →
                    </Link>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {PROMOS_POR_PRODUCTO[productoEditando].map((pr, i) => {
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

              {/* Categoría + Sabor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Categoría <span className="text-red-500">*</span></label>
                  <select value={form.categoria_id} onChange={(e) => { setForm(p => ({ ...p, categoria_id: parseInt(e.target.value) })); if (erroresForm.categoria_id) setErroresForm(p => ({ ...p, categoria_id: undefined })); }}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none cursor-pointer ${erroresForm.categoria_id ? 'border-red-300' : 'border-gray-200 focus:border-pier-verde'}`}>
                    <option value={0}>Seleccionar</option>
                    {CATEGORIAS.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                  </select>
                  {erroresForm.categoria_id && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertTriangle size={12} /> {erroresForm.categoria_id}</p>}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Sabor <span className="text-red-500">*</span></label>
                  <select value={form.sabor} onChange={(e) => { setForm(p => ({ ...p, sabor: e.target.value })); if (erroresForm.sabor) setErroresForm(p => ({ ...p, sabor: undefined })); }}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none cursor-pointer ${erroresForm.sabor ? 'border-red-300' : 'border-gray-200 focus:border-pier-verde'}`}>
                    <option value="">Seleccionar</option>
                    {SABORES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  {erroresForm.sabor && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertTriangle size={12} /> {erroresForm.sabor}</p>}
                </div>
              </div>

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

              {/* Tamaño + Tipo */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tamaño <span className="text-red-500">*</span></label>
                  <select value={form.tamano} onChange={(e) => { setForm(p => ({ ...p, tamano: e.target.value })); if (erroresForm.tamano) setErroresForm(p => ({ ...p, tamano: undefined })); }}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none cursor-pointer ${erroresForm.tamano ? 'border-red-300' : 'border-gray-200 focus:border-pier-verde'}`}>
                    <option value="">Seleccionar</option>
                    {TAMANOS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                  {erroresForm.tamano && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertTriangle size={12} /> {erroresForm.tamano}</p>}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tipo <span className="text-red-500">*</span></label>
                  <select value={form.tipo} onChange={(e) => { setForm(p => ({ ...p, tipo: e.target.value })); if (erroresForm.tipo) setErroresForm(p => ({ ...p, tipo: undefined })); }}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none cursor-pointer ${erroresForm.tipo ? 'border-red-300' : 'border-gray-200 focus:border-pier-verde'}`}>
                    <option value="">Seleccionar</option>
                    {TIPOS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                  {erroresForm.tipo && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertTriangle size={12} /> {erroresForm.tipo}</p>}
                </div>
              </div>

              {/* Imagen */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Imagen</label>
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 border-2 border-dashed border-gray-200">
                    {form.imagen_url ? (
                      <img src={form.imagen_url} alt="Preview" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400"><ImageIcon size={24} /></div>
                    )}
                  </div>
                  <div className="flex-1">
                    <input type="text" value={form.imagen_url} onChange={(e) => setForm(p => ({ ...p, imagen_url: e.target.value }))}
                      placeholder="URL de la imagen" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde" />
                    <p className="text-[11px] text-gray-400 mt-1">Se conectará con Cloudinary después.</p>
                  </div>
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
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => { setModalEliminar(false); setProductoEliminar(null); }} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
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

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50">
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