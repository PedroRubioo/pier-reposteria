import { useState, useEffect, useMemo, useCallback, type ReactNode } from 'react';
import { Search, Plus, Check, Pencil, Trash2, Eye, EyeOff, Tag, ChevronDown, Image as ImageIcon } from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { useAuth } from '../../context/AuthContext';
import { usarVistaDesdeCopia } from '../../pwa/estadoPwa';
import { textoError } from '../../direccion/componentes/ventas/utilidadesVentas';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import FranjaKpi from '../../components/admin/FranjaKpi';
import Boton from '../../components/admin/Boton';
import Insignia, { type TonoInsignia } from '../../components/admin/Insignia';
import EstadoVacio from '../../components/admin/EstadoVacio';
import Aviso from '../../components/admin/Aviso';
import Dialogo from '../../components/admin/Dialogo';
import DialogoTemporadas from '../../direccion/componentes/DialogoTemporadas';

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
const TIPOS_PROMO: { value: TipoPromocion; label: string; descripcion: string }[] = [
  { value: 'nuevo', label: 'Producto nuevo', descripcion: 'Etiqueta «Nuevo» visible por máximo 14 días. Se retira sola.' },
  { value: 'relampago', label: 'Oferta relámpago', descripcion: 'Descuento por tiempo limitado (máximo 72 horas), con temporizador visible.' },
  { value: 'temporada', label: 'De temporada', descripcion: 'Producto de temporada con duración de semanas o meses.' },
  { value: 'destacado', label: 'Destacado', descripcion: 'Etiqueta especial sin fecha límite. Máximo 6 productos destacados a la vez.' },
  { value: 'banner', label: 'Banner promocional', descripcion: 'Promoción principal de la tienda. Solo un banner activo a la vez.' },
];

const BADGES_DESTACADO: { value: BadgeDestacado; label: string }[] = [
  { value: 'mas_vendido', label: 'Más vendido' },
  { value: 'popular', label: 'Popular' },
  { value: 'favorito', label: 'Favorito' },
  { value: 'premium', label: 'Premium' },
];

const ESTADOS: Record<EstadoPromocion, { etiqueta: string; tono: TonoInsignia }> = {
  activa: { etiqueta: 'Activa', tono: 'positivo' },
  programada: { etiqueta: 'Programada', tono: 'neutro' },
  pausada: { etiqueta: 'Pausada', tono: 'neutro' },
  vencida: { etiqueta: 'Vencida', tono: 'neutro' },
};

// Sin conexión las promociones pueden venir de la copia guardada: no se guarda
// nada armado con ellas (Diseno_PWA.md §3.4)
const TEXTO_COPIA = 'Estás viendo una copia guardada sin conexión. Recarga la página con conexión para editar.';

const ESTACIONALES = ['Primavera', 'Verano', 'Otoño', 'Invierno'];
const TEMPORADAS_DEFAULT = ['Primavera', 'Verano', 'Otoño', 'Invierno', 'San Valentín', 'Día de las Madres', 'Día de Muertos', 'Navidad', 'Año Nuevo'];

// Campos del formulario con el sistema de diseño del panel (contrato §1)
const CAMPO =
  'h-9 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento';
const ETIQUETA = 'mb-1.5 block text-sm font-medium text-stone-700';
const OPCIONAL = 'font-normal text-stone-400';
const AYUDA = 'mt-1 text-xs text-stone-500';
const opcionElegible = (elegida: boolean) =>
  `rounded-lg border px-3 py-1.5 text-sm transition-colors ${elegida ? 'border-acento bg-acento/10 font-medium text-acento' : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'}`;

// Los porcentajes llegan como NUMERIC en texto ("15.00"): se muestran "15"
const formatoPorcentaje = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 });
const porcentaje = (valor: number | string) => formatoPorcentaje.format(Number(valor));

const generarCodigoAleatorio = (): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let codigo = 'PIER-';
  for (let i = 0; i < 6; i++) codigo += chars.charAt(Math.floor(Math.random() * chars.length));
  return codigo;
};

/** Foto pequeña del producto; sin foto (o si no carga) queda un recuadro gris */
const Miniatura = ({ url }: { url: string | null }) => (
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

/** Cifra pequeña con su etiqueta (precios y fechas del detalle) */
const Dato = ({ etiqueta, children }: { etiqueta: string; children: ReactNode }) => (
  <div className="rounded-lg border border-stone-200 bg-white px-3 py-2">
    <p className="text-xs text-stone-500">{etiqueta}</p>
    <div className="mt-0.5 text-sm text-stone-900">{children}</div>
  </div>
);

// ============================================
// COMPONENTE
// ============================================
const GestionPromociones = () => {
  const { user } = useAuth();
  // Las temporadas solo las administra dirección (promociones.temporadas)
  const esDireccion = user?.rol === 'direccion_general';

  const [promociones, setPromociones] = useState<Promocion[]>([]);
  const [cargando, setCargando] = useState(true);
  /** Motivo de la última carga fallida; sin promociones en pantalla se muestra en lugar del falso vacío */
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const vistaCopia = usarVistaDesdeCopia();
  const [productosDisponibles, setProductosDisponibles] = useState<{id: number; nombre: string; precio_chico: string; imagen_url: string | null}[]>([]);
  const [temporadasDB, setTemporadasDB] = useState<string[]>(TEMPORADAS_DEFAULT);
  const [dialogoTemporadas, setDialogoTemporadas] = useState(false);

  const anioActual = new Date().getFullYear();
  const temporadasConAnio = temporadasDB.map(t => ESTACIONALES.includes(t) ? `${t} ${anioActual}` : t);

  const cargarPromociones = async () => {
    try {
      // Todo con token: con conexión el service worker siempre trae lo del
      // servidor; sin conexión, la copia de esta persona (y guardar se bloquea)
      const lectura = { headers: { 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` } };
      const [promoRes, prodRes, tempRes] = await Promise.all([
        fetch(`${API_URL}/api/promociones`, lectura),
        fetch(`${API_URL}/api/productos`, lectura),
        fetch(`${API_URL}/api/configuracion/promociones`, lectura)
      ]);
      const promoData = await promoRes.json();
      const prodData = await prodRes.json();
      const tempData = await tempRes.json();
      if (promoData.success) {
        setPromociones(promoData.promociones);
        setErrorCarga(null);
      } else {
        // Sin conexión y sin copia llega el mensaje del service worker
        setErrorCarga(promoData.message || 'No se pudieron cargar las promociones. Intenta de nuevo.');
      }
      if (prodData.success) setProductosDisponibles(prodData.productos);
      if (tempData.success && Array.isArray(tempData.config?.temporadas)) setTemporadasDB(tempData.config.temporadas);
    } catch (e) {
      console.error('Error cargando promociones');
      setErrorCarga(textoError(e));
    }
    finally { setCargando(false); }
  };
  useEffect(() => { cargarPromociones(); }, []);

  const reintentar = () => {
    setCargando(true);
    setErrorCarga(null);
    void cargarPromociones();
  };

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
  // Alta o edición en camino: evita mandarla dos veces con un doble clic
  const [enviando, setEnviando] = useState(false);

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
  }, [busquedaProducto, productosDisponibles]);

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
    if (vistaCopia) return;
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
    // Solo se limpia y se cierra si el servidor la aceptó: con un rechazo
    // (p. ej. el 409 de dos promociones activas, contrato §4.12) el formulario
    // se queda abierto con lo capturado y el motivo en el aviso
    setEnviando(true);
    try {
      const res = await fetch(`${API_URL}/api/promociones`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (data.success) {
        mostrarToast('Promoción creada', 'exito');
        resetForm(); setModalCrear(false); cargarPromociones();
      } else mostrarToast(data.message || 'Error al crear', 'error');
    } catch { mostrarToast('Error de conexión', 'error'); }
    finally { setEnviando(false); }
  };

  const toggleEstado = async (id: number) => {
    const promo = promociones.find(p => p.id === id);
    if (!promo || vistaCopia) return;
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
    if (!editandoPromo || vistaCopia) return;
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
    // Como al crear: se cierra solo si el servidor aceptó el cambio
    setEnviando(true);
    try {
      const res = await fetch(`${API_URL}/api/promociones/${editandoPromo.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (data.success) {
        mostrarToast('Promoción actualizada', 'exito');
        setEditandoPromo(null); cargarPromociones();
      } else mostrarToast(data.message || 'Error', 'error');
    } catch { mostrarToast('Error de conexión', 'error'); }
    finally { setEnviando(false); }
  };

  const eliminarPromocion = async () => {
    if (!modalEliminar || vistaCopia) return;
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
  const nombreBadge = (badge?: string) => BADGES_DESTACADO.find(b => b.value === badge)?.label;
  const precioConDescuento = (precio: number | string, descuento: number) =>
    `$${Math.round(parseFloat(String(precio)) * (1 - descuento / 100)).toLocaleString('es-MX')}`;
  const precio = (valor: number | string) => `$${parseFloat(String(valor)).toLocaleString('es-MX')}`;

  /** Línea de vista previa del precio con el descuento escrito en el formulario */
  const vistaPreviaDescuento = productoSeleccionado && formDescuento ? (
    <p className={AYUDA}>
      Precio con descuento:{' '}
      <span className="font-medium tabular-nums text-stone-900">{precioConDescuento(productoSeleccionado.precio_chico, Number(formDescuento))}</span>{' '}
      <span className="tabular-nums text-stone-400 line-through">{precio(productoSeleccionado.precio_chico)}</span>
    </p>
  ) : null;

  const camposFechas = (tipoInput: 'date' | 'datetime-local', etiquetaInicio: string, etiquetaFin: string) => (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div>
        <label htmlFor="promo-inicio" className={ETIQUETA}>{etiquetaInicio}</label>
        <input id="promo-inicio" type={tipoInput} value={formFechaInicio} onChange={(e) => setFormFechaInicio(e.target.value)} className={CAMPO} />
      </div>
      <div>
        <label htmlFor="promo-fin" className={ETIQUETA}>{etiquetaFin}</label>
        <input id="promo-fin" type={tipoInput} value={formFechaFin} onChange={(e) => setFormFechaFin(e.target.value)} className={CAMPO} />
      </div>
    </div>
  );

  // La carga falló y no hay nada que mostrar: ni cifras en 0 ni «No hay promociones»
  const sinPromociones = !cargando && errorCarga !== null && promociones.length === 0;

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Promociones"
        subtitulo="Ofertas, productos nuevos, de temporada, destacados y el banner de la tienda."
        acciones={
          <>
            {esDireccion && (
              <Boton variante="secundario" onClick={() => setDialogoTemporadas(true)} disabled={vistaCopia}>Administrar temporadas</Boton>
            )}
            <Boton icono={Plus} onClick={() => { resetForm(); setModalCrear(true); }}>Nueva promoción</Boton>
          </>
        }
      />

      {/* Sin promociones no hay nada que editar: basta el error de abajo */}
      {vistaCopia && !sinPromociones && <Aviso tono="aviso">{TEXTO_COPIA}</Aviso>}

      {sinPromociones ? (
        <Aviso
          tono="error"
          titulo="No se pudieron cargar las promociones"
          accion={<Boton variante="secundario" onClick={reintentar}>Reintentar</Boton>}
        >
          {errorCarga}
        </Aviso>
      ) : (
        <section className="space-y-3" aria-labelledby="promos-activas">
          <h2 id="promos-activas" className="text-[15px] font-semibold text-stone-900">Activas ahora</h2>
          <FranjaKpi
            cargando={cargando}
            celdasCargando={5}
            cifras={[
              { etiqueta: 'Productos nuevos', valor: String(stats.nuevos) },
              { etiqueta: 'Ofertas relámpago', valor: String(stats.relampago) },
              { etiqueta: 'De temporada', valor: String(stats.temporada) },
              { etiqueta: 'Destacados', valor: `${stats.destacados} de 6` },
              { etiqueta: 'Banner', valor: `${stats.banner} de 1` },
            ]}
          />
        </section>
      )}

      {/* Filtros */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" aria-hidden="true" />
          <input type="text" placeholder="Buscar por producto o banner" aria-label="Buscar promociones" value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)} className={`${CAMPO} pl-9`} />
        </div>
        <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)} aria-label="Filtrar por tipo"
          className="h-9 cursor-pointer rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento">
          <option value="todos">Todos los tipos</option>
          {TIPOS_PROMO.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>

      {/* Lista */}
      {!sinPromociones && <div className="tarjeta-admin overflow-hidden">
        {cargando ? (
          <p className="px-4 py-12 text-center text-sm text-stone-500">Cargando promociones…</p>
        ) : promosFiltradas.length === 0 ? (
          <EstadoVacio
            icono={Tag}
            titulo="No hay promociones"
            descripcion={promociones.length > 0 ? 'Prueba con otra búsqueda o tipo.' : 'Crea una promoción para empezar.'}
          />
        ) : (
          <ul className="divide-y divide-stone-100">
            {promosFiltradas.map(promo => {
              const tipoConfig = getTipoConfig(promo.tipo);
              const estado = ESTADOS[promo.estado] ?? ESTADOS.activa;
              const isExp = expandido === promo.id;
              return (
                <li key={promo.id}>
                  <button
                    type="button"
                    onClick={() => setExpandido(isExp ? null : promo.id)}
                    aria-expanded={isExp}
                    aria-controls={`promo-detalle-${promo.id}`}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-stone-50"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Miniatura url={promo.producto_imagen} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-medium text-stone-900">{promo.producto_nombre || promo.titulo_banner}</p>
                          <Insignia>{tipoConfig.label}</Insignia>
                          <Insignia tono={estado.tono}>{estado.etiqueta}</Insignia>
                        </div>
                        <p className="mt-0.5 text-xs text-stone-500">
                          {promo.tipo === 'nuevo' && promo.fecha_expiracion_nuevo && `${diasRestantesNuevo(promo.fecha_expiracion_nuevo)} días restantes`}
                          {promo.tipo === 'relampago' && promo.fecha_fin && promo.estado !== 'vencida' && tiempoRestanteRelampago(promo.fecha_fin)}
                          {promo.tipo === 'temporada' && promo.nombre_temporada}
                          {promo.tipo === 'destacado' && nombreBadge(promo.badge_destacado)}
                          {promo.tipo === 'banner' && promo.producto_nombre && promo.titulo_banner}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-shrink-0 items-center gap-3">
                      {promo.descuento_porcentaje ? (
                        <span className="text-sm font-medium tabular-nums text-stone-900">-{porcentaje(promo.descuento_porcentaje)} %</span>
                      ) : null}
                      <ChevronDown size={16} className={`text-stone-400 transition-transform ${isExp ? 'rotate-180' : ''}`} aria-hidden="true" />
                    </div>
                  </button>
                  {isExp && (
                    <div id={`promo-detalle-${promo.id}`} className="space-y-3 border-t border-stone-100 bg-stone-50 px-4 py-4">
                      {/* Info específica del tipo */}
                      {promo.tipo === 'nuevo' && promo.fecha_expiracion_nuevo && (
                        <p className="text-sm text-stone-700">
                          La etiqueta «Nuevo» se retira sola el {formatFecha(promo.fecha_expiracion_nuevo)} ({diasRestantesNuevo(promo.fecha_expiracion_nuevo)} días restantes).
                        </p>
                      )}
                      {promo.tipo === 'temporada' && promo.nombre_temporada && (
                        <p className="text-sm text-stone-700">Temporada: <span className="font-medium text-stone-900">{promo.nombre_temporada}</span></p>
                      )}
                      {promo.tipo === 'destacado' && promo.badge_destacado && (
                        <p className="text-sm text-stone-700">
                          Etiqueta: <span className="font-medium text-stone-900">{nombreBadge(promo.badge_destacado)}</span> · sin fecha de vencimiento
                        </p>
                      )}

                      {/* Precios con descuento */}
                      {promo.descuento_porcentaje && promo.precio_chico ? (
                        <div className={`grid gap-3 ${promo.precio_grande ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:max-w-xs'}`}>
                          <Dato etiqueta={promo.precio_grande ? 'Precio chico' : 'Precio'}>
                            <span className="tabular-nums text-stone-400 line-through">{precio(promo.precio_chico)}</span>{' '}
                            <span className="font-medium tabular-nums">{precioConDescuento(promo.precio_chico, promo.descuento_porcentaje)}</span>
                          </Dato>
                          {promo.precio_grande && (
                            <Dato etiqueta="Precio grande">
                              <span className="tabular-nums text-stone-400 line-through">{precio(promo.precio_grande)}</span>{' '}
                              <span className="font-medium tabular-nums">{precioConDescuento(promo.precio_grande, promo.descuento_porcentaje)}</span>
                            </Dato>
                          )}
                        </div>
                      ) : null}

                      {/* Fechas (relámpago, temporada, banner) */}
                      {(promo.fecha_inicio || promo.fecha_fin) && (
                        <div className="grid grid-cols-2 gap-3 sm:max-w-md">
                          <Dato etiqueta="Inicio">{formatFechaHora(promo.fecha_inicio)}</Dato>
                          <Dato etiqueta="Fin">{formatFechaHora(promo.fecha_fin)}</Dato>
                        </div>
                      )}

                      {promo.tipo === 'banner' && (
                        <div className="rounded-lg border border-stone-200 bg-white p-4">
                          <p className="text-xs text-stone-500">Así se anuncia</p>
                          <p className="mt-1 text-base font-semibold text-stone-900">{promo.titulo_banner}</p>
                          {promo.subtitulo_banner && <p className="text-sm text-stone-700">{promo.subtitulo_banner}</p>}
                          {promo.descuento_porcentaje_banner && (
                            <p className="mt-1 text-sm font-medium text-stone-900">{porcentaje(promo.descuento_porcentaje_banner)} % de descuento</p>
                          )}
                          {promo.descripcion_banner && <p className="mt-1 text-sm text-stone-500">{promo.descripcion_banner}</p>}
                          {promo.codigo_descuento && (
                            <p className="mt-2 text-sm text-stone-700">
                              Código <span className="rounded-md bg-stone-100 px-2 py-0.5 font-mono font-medium text-stone-900">{promo.codigo_descuento}</span>
                              {promo.descuento_porcentaje_banner && <span className="text-stone-500"> = {porcentaje(promo.descuento_porcentaje_banner)} % de descuento</span>}
                            </p>
                          )}
                          <p className="mt-2 text-xs text-stone-500">{formatFecha(promo.fecha_inicio)} al {formatFecha(promo.fecha_fin)}</p>
                        </div>
                      )}

                      <div className="flex flex-col gap-3 border-t border-stone-200 pt-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-stone-500">Creada el {formatFecha(promo.created_at)}</p>
                        <div className="flex flex-wrap items-center gap-2">
                          {promo.estado !== 'vencida' && (
                            <>
                              <Boton variante="secundario" icono={Pencil} onClick={() => abrirEdicion(promo)}>Editar</Boton>
                              <Boton variante="secundario" icono={promo.estado === 'activa' ? EyeOff : Eye} onClick={() => toggleEstado(promo.id)} disabled={vistaCopia}>
                                {promo.estado === 'activa' ? 'Pausar' : 'Activar'}
                              </Boton>
                            </>
                          )}
                          <Boton variante="peligro" icono={Trash2} onClick={() => setModalEliminar(promo)} disabled={vistaCopia}>Eliminar</Boton>
                        </div>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>}

      {/* DIÁLOGO CREAR */}
      <Dialogo
        abierto={modalCrear}
        alCerrar={() => setModalCrear(false)}
        bloqueado={enviando}
        titulo="Nueva promoción"
        pie={
          <>
            <Boton variante="secundario" onClick={() => setModalCrear(false)}>Cancelar</Boton>
            <Boton icono={Plus} onClick={crearPromocion} cargando={enviando} disabled={vistaCopia}>Crear promoción</Boton>
          </>
        }
      >
        <div className="space-y-5">
          {vistaCopia && <Aviso tono="aviso">{TEXTO_COPIA}</Aviso>}
          {/* Tipo */}
          <fieldset>
            <legend className={ETIQUETA}>Tipo de promoción</legend>
            <div className="grid gap-2">
              {TIPOS_PROMO.map(tipo => (
                <label key={tipo.value}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                    formTipo === tipo.value ? 'border-acento bg-acento/5' : 'border-stone-200 hover:bg-stone-50'
                  }`}>
                  <input type="radio" name="tipo-promocion" value={tipo.value} checked={formTipo === tipo.value}
                    onChange={() => setFormTipo(tipo.value)} className="mt-0.5 h-4 w-4 flex-shrink-0 accent-acento" />
                  <span>
                    <span className="block text-sm font-medium text-stone-900">{tipo.label}</span>
                    <span className="block text-xs text-stone-500">{tipo.descripcion}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Producto */}
          {formTipo && (
            <fieldset>
              <legend className={ETIQUETA}>Producto</legend>
              <input type="text" placeholder="Buscar producto" aria-label="Buscar producto" value={busquedaProducto}
                onChange={(e) => setBusquedaProducto(e.target.value)} className={`${CAMPO} mb-2`} />
              <div className="max-h-48 space-y-0.5 overflow-y-auto rounded-lg border border-stone-200 p-1">
                {productosFiltrados.map(p => (
                  <label key={p.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-md p-2 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-acento ${
                      formProductoId === p.id ? 'bg-acento/10' : 'hover:bg-stone-50'
                    }`}>
                    <input type="radio" name="producto-promocion" className="sr-only" checked={formProductoId === p.id}
                      onChange={() => setFormProductoId(p.id)} />
                    <Miniatura url={p.imagen_url} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-stone-900">{p.nombre}</span>
                      <span className="block text-xs tabular-nums text-stone-500">{precio(p.precio_chico)}</span>
                    </span>
                    {formProductoId === p.id && <Check size={16} className="flex-shrink-0 text-acento" aria-hidden="true" />}
                  </label>
                ))}
                {productosFiltrados.length === 0 && (
                  <p className="px-2 py-3 text-sm text-stone-500">No hay productos con ese nombre.</p>
                )}
              </div>
            </fieldset>
          )}

          {/* Campos específicos */}
          {formTipo && formProductoId && (
            <>
              {formTipo === 'nuevo' && (
                <Aviso>La etiqueta «Nuevo» se muestra 14 días a partir de ahora y se retira sola. Puedes pausarla o eliminarla antes.</Aviso>
              )}
              {formTipo === 'relampago' && (
                <div className="space-y-4">
                  <div>
                    <label htmlFor="promo-descuento" className={ETIQUETA}>Descuento (%)</label>
                    <input id="promo-descuento" type="number" min="1" max="90" value={formDescuento} onChange={(e) => setFormDescuento(e.target.value)}
                      placeholder="Ej.: 25" className={`${CAMPO} tabular-nums`} />
                    {vistaPreviaDescuento}
                  </div>
                  {camposFechas('datetime-local', 'Inicio', 'Fin (máximo 72 horas)')}
                  <p className={AYUDA}>La oferta se desactiva sola al vencer.</p>
                </div>
              )}
              {formTipo === 'temporada' && (
                <div className="space-y-4">
                  <fieldset>
                    <legend className={ETIQUETA}>Temporada</legend>
                    <div className="flex flex-wrap gap-2">
                      {temporadasConAnio.map(t => (
                        <button key={t} type="button" onClick={() => setFormTemporada(t)} aria-pressed={formTemporada === t}
                          className={opcionElegible(formTemporada === t)}>{t}</button>
                      ))}
                    </div>
                  </fieldset>
                  {camposFechas('date', 'Inicio', 'Fin')}
                  <div>
                    <label htmlFor="promo-descuento" className={ETIQUETA}>Descuento (%) <span className={OPCIONAL}>(opcional)</span></label>
                    <input id="promo-descuento" type="number" min="1" max="90" value={formDescuento} onChange={(e) => setFormDescuento(e.target.value)}
                      placeholder="Ej.: 15" className={`${CAMPO} tabular-nums`} />
                    {vistaPreviaDescuento}
                  </div>
                  <p className={AYUDA}>La etiqueta de temporada se retira sola al terminar las fechas.</p>
                </div>
              )}
              {formTipo === 'destacado' && (
                <div className="space-y-4">
                  <fieldset>
                    <legend className={ETIQUETA}>Etiqueta</legend>
                    <div className="flex flex-wrap gap-2">
                      {BADGES_DESTACADO.map(b => (
                        <button key={b.value} type="button" onClick={() => setFormBadge(b.value)} aria-pressed={formBadge === b.value}
                          className={opcionElegible(formBadge === b.value)}>{b.label}</button>
                      ))}
                    </div>
                  </fieldset>
                  {stats.destacados >= 5 && (
                    <Aviso tono="aviso">
                      {stats.destacados} de 6 productos destacados. {stats.destacados >= 6 ? 'Retira uno primero.' : 'Queda un lugar.'}
                    </Aviso>
                  )}
                  <div>
                    <label htmlFor="promo-descuento" className={ETIQUETA}>Descuento (%) <span className={OPCIONAL}>(opcional)</span></label>
                    <input id="promo-descuento" type="number" min="1" max="90" value={formDescuento} onChange={(e) => setFormDescuento(e.target.value)}
                      placeholder="Ej.: 10" className={`${CAMPO} tabular-nums`} />
                    {vistaPreviaDescuento}
                  </div>
                  <p className={AYUDA}>Sin fecha de vencimiento: se muestra hasta que la retires.</p>
                </div>
              )}
              {formTipo === 'banner' && (
                <div className="space-y-4">
                  <div>
                    <label htmlFor="promo-titulo" className={ETIQUETA}>Título</label>
                    <input id="promo-titulo" type="text" value={formTituloBanner} onChange={(e) => setFormTituloBanner(e.target.value)}
                      placeholder="Ej.: Semana del tres leches" className={CAMPO} />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="promo-subtitulo" className={ETIQUETA}>Subtítulo <span className={OPCIONAL}>(opcional)</span></label>
                      <input id="promo-subtitulo" type="text" value={formSubtituloBanner} onChange={(e) => setFormSubtituloBanner(e.target.value)}
                        placeholder="Ej.: ¡No te lo pierdas!" className={CAMPO} />
                    </div>
                    <div>
                      <label htmlFor="promo-descuento-banner" className={ETIQUETA}>Descuento (%) <span className={OPCIONAL}>(opcional)</span></label>
                      <input id="promo-descuento-banner" type="number" min="1" max="90" value={formDescuentoBanner} onChange={(e) => setFormDescuentoBanner(e.target.value)}
                        placeholder="Ej.: 20" className={`${CAMPO} tabular-nums`} />
                      {formDescuentoBanner && <p className={AYUDA}>Se aplica {formDescuentoBanner} % con el código.</p>}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="promo-codigo" className={ETIQUETA}>Código de descuento <span className={OPCIONAL}>(opcional)</span></label>
                      <div className="flex gap-2">
                        <input id="promo-codigo" type="text" value={formCodigoDescuento} maxLength={20} minLength={5}
                          onChange={(e) => setFormCodigoDescuento(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
                          placeholder="Ej.: TRESLECHES20" aria-invalid={formCodigoDescuento.length > 0 && formCodigoDescuento.length < 5 ? true : undefined}
                          className={`${CAMPO} min-w-0 font-mono ${formCodigoDescuento && formCodigoDescuento.length < 5 ? 'border-red-300 focus:border-red-600 focus:ring-red-600' : ''}`} />
                        <Boton variante="secundario" onClick={() => setFormCodigoDescuento(generarCodigoAleatorio())} title="Generar un código al azar">
                          Generar
                        </Boton>
                      </div>
                      <p className={`${AYUDA} flex justify-between gap-2`}>
                        <span>Letras, números y guiones; de 5 a 20 caracteres.</span>
                        {formCodigoDescuento && (
                          <span className={`tabular-nums ${formCodigoDescuento.length < 5 ? 'text-red-700' : ''}`}>{formCodigoDescuento.length}/20</span>
                        )}
                      </p>
                    </div>
                    <div>
                      <label htmlFor="promo-descripcion" className={ETIQUETA}>Descripción <span className={OPCIONAL}>(opcional)</span></label>
                      <input id="promo-descripcion" type="text" value={formDescripcionBanner} onChange={(e) => setFormDescripcionBanner(e.target.value)}
                        placeholder="Ej.: En todos los pasteles" className={CAMPO} />
                    </div>
                  </div>
                  {camposFechas('date', 'Desde', 'Hasta')}
                  {stats.banner >= 1 && (
                    <Aviso tono="aviso">Ya hay un banner activo. Pausa o elimina el actual primero.</Aviso>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </Dialogo>

      {/* DIÁLOGO EDITAR */}
      <Dialogo
        abierto={editandoPromo !== null}
        alCerrar={() => setEditandoPromo(null)}
        bloqueado={enviando}
        titulo="Editar promoción"
        descripcion={editandoPromo ? `${editandoPromo.producto_nombre} · ${getTipoConfig(editandoPromo.tipo).label}` : undefined}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setEditandoPromo(null)}>Cancelar</Boton>
            <Boton onClick={guardarEdicion} cargando={enviando} disabled={vistaCopia}>Guardar cambios</Boton>
          </>
        }
      >
        {editandoPromo && (
          <div className="space-y-4">
            {vistaCopia && <Aviso tono="aviso">{TEXTO_COPIA}</Aviso>}
            {/* Descuento */}
            <div>
              <label htmlFor="editar-descuento" className={ETIQUETA}>
                Descuento (%) {editandoPromo.tipo !== 'relampago' && <span className={OPCIONAL}>(opcional)</span>}
              </label>
              <input id="editar-descuento" type="number" min="1" max="90" value={editDescuento} onChange={(e) => setEditDescuento(e.target.value)}
                placeholder="Ej.: 15" className={`${CAMPO} tabular-nums`} />
            </div>

            {/* Fechas (relámpago, temporada, banner) */}
            {(editandoPromo.tipo === 'relampago' || editandoPromo.tipo === 'temporada' || editandoPromo.tipo === 'banner') && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="editar-inicio" className={ETIQUETA}>Inicio</label>
                  <input id="editar-inicio" type="date" value={editFechaInicio} onChange={(e) => setEditFechaInicio(e.target.value)} className={CAMPO} />
                </div>
                <div>
                  <label htmlFor="editar-fin" className={ETIQUETA}>Fin</label>
                  <input id="editar-fin" type="date" value={editFechaFin} onChange={(e) => setEditFechaFin(e.target.value)} className={CAMPO} />
                </div>
              </div>
            )}

            {/* Temporada */}
            {editandoPromo.tipo === 'temporada' && (
              <fieldset>
                <legend className={ETIQUETA}>Temporada</legend>
                <div className="flex flex-wrap gap-2">
                  {temporadasConAnio.map(t => (
                    <button key={t} type="button" onClick={() => setEditTemporada(t)} aria-pressed={editTemporada === t}
                      className={opcionElegible(editTemporada === t)}>{t}</button>
                  ))}
                </div>
              </fieldset>
            )}

            {/* Destacado */}
            {editandoPromo.tipo === 'destacado' && (
              <fieldset>
                <legend className={ETIQUETA}>Etiqueta</legend>
                <div className="flex flex-wrap gap-2">
                  {BADGES_DESTACADO.map(b => (
                    <button key={b.value} type="button" onClick={() => setEditBadge(b.value)} aria-pressed={editBadge === b.value}
                      className={opcionElegible(editBadge === b.value)}>{b.label}</button>
                  ))}
                </div>
              </fieldset>
            )}

            {/* Banner */}
            {editandoPromo.tipo === 'banner' && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="editar-titulo" className={ETIQUETA}>Título</label>
                  <input id="editar-titulo" type="text" value={editTituloBanner} onChange={(e) => setEditTituloBanner(e.target.value)} className={CAMPO} />
                </div>
                <div>
                  <label htmlFor="editar-subtitulo" className={ETIQUETA}>Subtítulo</label>
                  <input id="editar-subtitulo" type="text" value={editSubtituloBanner} onChange={(e) => setEditSubtituloBanner(e.target.value)} className={CAMPO} />
                </div>
                <div>
                  <label htmlFor="editar-descripcion" className={ETIQUETA}>Descripción</label>
                  <textarea id="editar-descripcion" value={editDescripcionBanner} onChange={(e) => setEditDescripcionBanner(e.target.value)} rows={2}
                    className="w-full resize-none rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento" />
                </div>
                <div>
                  <label htmlFor="editar-codigo" className={ETIQUETA}>Código de descuento</label>
                  <input id="editar-codigo" type="text" value={editCodigoDescuento} onChange={(e) => setEditCodigoDescuento(e.target.value.toUpperCase())}
                    placeholder="Ej.: PIER20" className={`${CAMPO} font-mono`} />
                </div>
              </div>
            )}
          </div>
        )}
      </Dialogo>

      {/* DIÁLOGO ELIMINAR */}
      <Dialogo
        abierto={modalEliminar !== null}
        alCerrar={() => setModalEliminar(null)}
        titulo="Eliminar promoción"
        tamano="sm"
        pie={
          <>
            <Boton variante="secundario" onClick={() => setModalEliminar(null)}>Cancelar</Boton>
            <Boton variante="peligro" onClick={eliminarPromocion} disabled={vistaCopia}>Eliminar</Boton>
          </>
        }
      >
        {modalEliminar && (
          <p>
            ¿Eliminar la promoción «{getTipoConfig(modalEliminar.tipo).label}» de{' '}
            <span className="font-medium text-stone-900">{modalEliminar.producto_nombre}</span>? Deja de verse en la tienda de inmediato.
          </p>
        )}
      </Dialogo>

      {/* Administrar temporadas (solo dirección) */}
      {esDireccion && dialogoTemporadas && (
        <DialogoTemporadas
          alCerrar={() => setDialogoTemporadas(false)}
          alGuardar={(lista) => {
            setTemporadasDB(lista);
            setDialogoTemporadas(false);
            mostrarToast('Temporadas guardadas', 'exito');
          }}
        />
      )}

      {toast && (
        <Aviso flotante tono={toast.tipo === 'exito' ? 'exito' : 'error'} alCerrar={() => setToast(null)}>
          {toast.mensaje}
        </Aviso>
      )}
    </div>
  );
};

export default GestionPromociones;
