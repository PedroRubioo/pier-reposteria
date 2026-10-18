import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import VincularAlexa from '../../components/VincularAlexa';
import {
  Package, ClipboardList, Clock, Check, TrendingUp, Star,
  RotateCcw, MessageSquareWarning, ArrowRight, DollarSign,
  Tags, Megaphone, Zap, Leaf, Sparkles, Gift, Timer, Croissant
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { paletaGraficas } from '../../utils/paletaGraficas';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

interface Pedido {
  id: number;
  numero: string;
  total: string;
  estado: string;
  created_at: string;
  cliente_nombre: string;
  cliente_apellido: string;
}

interface Promocion {
  id: number;
  tipo: string;
  producto_nombre: string | null;
  descuento_porcentaje: number | null;
  fecha_fin: string | null;
  nombre_temporada: string | null;
  titulo_banner: string | null;
  codigo_descuento: string | null;
}

interface PuntoVentas {
  dia: string;
  ventas: number;
}

interface Estadisticas {
  pedidosPendientes: number;
  pedidosEnPreparacion: number;
  pedidosListos: number;
  pedidosCompletadosHoy: number;
  ventasHoy: number;
  ventasSemana: number;
  reembolsosPendientes: number;
  quejasPendientes: number;
  resenasPendientes: number;
  productosActivos: number;
  categoriasActivas: number;
  promocionesActivas: number;
}

const isToday = (dateStr: string) => new Date(dateStr).toDateString() === new Date().toDateString();

const isThisWeek = (dateStr: string) => {
  const d = new Date(dateStr);
  const today = new Date();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  return d >= monday && d <= today;
};

const getPromoStyle = (tipo: string) => {
  switch (tipo) {
    case 'relampago': return { Icon: Zap, badge: 'bg-orange-50 text-orange-600' };
    case 'temporada': return { Icon: Leaf, badge: 'bg-green-50 text-green-600' };
    case 'nuevo': return { Icon: Sparkles, badge: 'bg-purple-50 text-purple-600' };
    case 'banner': return { Icon: Gift, badge: 'bg-pier-dorado/10 text-pier-dorado' };
    default: return { Icon: Megaphone, badge: 'bg-blue-50 text-blue-600' };
  }
};

const getEstadoStyle = (estado: string) => {
  switch (estado) {
    case 'pendiente': return { label: 'Pendiente', color: 'bg-yellow-50 text-yellow-700', dot: 'bg-yellow-500' };
    case 'en_preparacion': return { label: 'En preparación', color: 'bg-blue-50 text-blue-700', dot: 'bg-blue-500' };
    case 'listo': return { label: 'Listo', color: 'bg-green-50 text-green-700', dot: 'bg-green-500' };
    case 'completado': return { label: 'Completado', color: 'bg-gray-100 text-gray-600', dot: 'bg-gray-400' };
    default: return { label: estado, color: 'bg-gray-100 text-gray-500', dot: 'bg-gray-400' };
  }
};

export default function DashboardEmpleado() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Estadisticas>({
    pedidosPendientes: 0, pedidosEnPreparacion: 0, pedidosListos: 0,
    pedidosCompletadosHoy: 0, ventasHoy: 0, ventasSemana: 0,
    reembolsosPendientes: 0, quejasPendientes: 0, resenasPendientes: 0,
    productosActivos: 0, categoriasActivas: 0, promocionesActivas: 0,
  });
  const [promos, setPromos] = useState<Promocion[]>([]);
  const [recientes, setRecientes] = useState<Pedido[]>([]);
  const [serieVentas, setSerieVentas] = useState<PuntoVentas[]>([]);

  const cargarDatos = useCallback(async (silencioso = false) => {
    try {
      if (!silencioso) setLoading(true);
      const h = getHeaders();
      const [pedidosR, reembolsosR, quejasR, resenasR, promosR, productosR, categoriasR] = await Promise.all([
        fetch(`${API_URL}/api/pedidos`, { headers: h }).then(r => r.json()),
        fetch(`${API_URL}/api/reembolsos`, { headers: h }).then(r => r.json()),
        fetch(`${API_URL}/api/quejas`, { headers: h }).then(r => r.json()),
        fetch(`${API_URL}/api/resenas?estado=pendiente`, { headers: h }).then(r => r.json()),
        fetch(`${API_URL}/api/promociones/activas`).then(r => r.json()),
        fetch(`${API_URL}/api/productos`).then(r => r.json()),
        fetch(`${API_URL}/api/categorias`).then(r => r.json()),
      ]);

      const pedidos: Pedido[] = pedidosR.pedidos || [];
      const reembolsos = reembolsosR.reembolsos || [];
      const quejas = quejasR.quejas || [];
      const resenas = resenasR.resenas || [];
      const promociones: Promocion[] = promosR.promociones || [];
      const productos = productosR.productos || [];
      const categorias = categoriasR.categorias || [];

      setStats({
        pedidosPendientes: pedidos.filter(p => p.estado === 'pendiente').length,
        pedidosEnPreparacion: pedidos.filter(p => p.estado === 'en_preparacion').length,
        pedidosListos: pedidos.filter(p => p.estado === 'listo').length,
        pedidosCompletadosHoy: pedidos.filter(p => p.estado === 'completado' && isToday(p.created_at)).length,
        ventasHoy: pedidos.filter(p => isToday(p.created_at) && p.estado !== 'cancelado').reduce((s, p) => s + parseFloat(p.total), 0),
        ventasSemana: pedidos.filter(p => isThisWeek(p.created_at) && p.estado !== 'cancelado').reduce((s, p) => s + parseFloat(p.total), 0),
        reembolsosPendientes: reembolsos.filter((r: { estado: string }) => r.estado === 'pendiente').length,
        quejasPendientes: quejas.filter((q: { estado: string }) => q.estado === 'pendiente').length,
        resenasPendientes: resenas.length,
        productosActivos: productos.filter((p: { activo: boolean }) => p.activo).length,
        categoriasActivas: categorias.filter((c: { activo: boolean }) => c.activo).length,
        promocionesActivas: promociones.length,
      });
      setPromos(promociones.slice(0, 4));
      setRecientes(pedidos.slice(0, 4));

      // Serie real de los últimos 7 días (mismos pedidos ya obtenidos)
      const dias: PuntoVentas[] = [];
      for (let i = 6; i >= 0; i--) {
        const inicio = new Date();
        inicio.setDate(inicio.getDate() - i);
        inicio.setHours(0, 0, 0, 0);
        const fin = new Date(inicio);
        fin.setDate(inicio.getDate() + 1);
        const ventasDia = pedidos
          .filter(p => { const c = new Date(p.created_at); return c >= inicio && c < fin && p.estado !== 'cancelado'; })
          .reduce((s, p) => s + parseFloat(p.total), 0);
        dias.push({ dia: inicio.toLocaleDateString('es-MX', { weekday: 'short' }), ventas: Math.round(ventasDia) });
      }
      setSerieVentas(dias);
    } catch (error) {
      console.error('Error cargando dashboard:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { cargarDatos(); }, [cargarDatos]);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(() => cargarDatos(true), 30000);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-24 esqueleto" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lista-escalonada">
          <div className="h-28 esqueleto" /><div className="h-28 esqueleto" /><div className="h-28 esqueleto" /><div className="h-28 esqueleto" />
        </div>
        <div className="h-72 esqueleto" />
        <div className="h-40 esqueleto" />
      </div>
    );
  }

  const paleta = paletaGraficas();

  const getPromoDetail = (promo: Promocion) => {
    if (promo.descuento_porcentaje) return `${promo.descuento_porcentaje}% OFF`;
    if (promo.codigo_descuento) return promo.codigo_descuento;
    if (promo.nombre_temporada) return promo.nombre_temporada;
    return promo.tipo;
  };

  const getTimeLeft = (promo: Promocion) => {
    if (!promo.fecha_fin) return null;
    const diff = new Date(promo.fecha_fin).getTime() - Date.now();
    if (diff <= 0) return 'Expirada';
    const days = Math.floor(diff / 86400000);
    if (days > 0) return `${days} día${days > 1 ? 's' : ''}`;
    return `${Math.floor(diff / 3600000)}h`;
  };

  return (
    <div className="space-y-6">
      {/* Bienvenida */}
      <div className="relative overflow-hidden bg-gradient-to-r from-pier-verde to-pier-verde-oscuro rounded-2xl p-6 text-white anim-aparicion">
        <Croissant size={120} className="absolute -right-4 -bottom-8 text-white/10 rotate-12 pointer-events-none" />
        <h1 className="text-2xl font-bold mb-1">
          Buen día, {user?.nombre?.split(' ')[0] || 'Empleado'}
        </h1>
        <p className="text-white/80 text-sm">
          Tienes {stats.pedidosPendientes} pedido{stats.pedidosPendientes !== 1 ? 's' : ''} pendiente{stats.pedidosPendientes !== 1 ? 's' : ''} y {stats.reembolsosPendientes} reembolso{stats.reembolsosPendientes !== 1 ? 's' : ''} por revisar hoy.
        </p>
      </div>

      {/* KPIs principales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lista-escalonada">
        <Link to="/empleado/pedidos" className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm hover:shadow-md hover:border-pier-verde/30 transition-all group">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-yellow-50 rounded-lg flex items-center justify-center"><Clock size={20} className="text-yellow-600" /></div>
            <ArrowRight size={16} className="text-gray-300 group-hover:text-pier-verde transition-colors" />
          </div>
          <p className="text-2xl font-bold text-gray-800">{stats.pedidosPendientes}</p>
          <p className="text-xs text-gray-500">Pedidos pendientes</p>
        </Link>
        <Link to="/empleado/pedidos" className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm hover:shadow-md hover:border-pier-verde/30 transition-all group">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center"><Package size={20} className="text-blue-600" /></div>
            <ArrowRight size={16} className="text-gray-300 group-hover:text-pier-verde transition-colors" />
          </div>
          <p className="text-2xl font-bold text-gray-800">{stats.pedidosCompletadosHoy}</p>
          <p className="text-xs text-gray-500">Completados hoy</p>
        </Link>
        <Link to="/empleado/pedidos" className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm hover:shadow-md hover:border-pier-verde/30 transition-all group">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center"><Check size={20} className="text-green-600" /></div>
            <ArrowRight size={16} className="text-gray-300 group-hover:text-pier-verde transition-colors" />
          </div>
          <p className="text-2xl font-bold text-gray-800">{stats.pedidosListos}</p>
          <p className="text-xs text-gray-500">Listos para recoger</p>
        </Link>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-pier-verde/10 rounded-lg flex items-center justify-center"><DollarSign size={20} className="text-pier-verde" /></div>
            <span className="text-xs text-green-600 font-medium flex items-center gap-0.5"><TrendingUp size={12} /> Hoy</span>
          </div>
          <p className="text-2xl font-bold text-gray-800">${stats.ventasHoy.toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</p>
          <p className="text-xs text-gray-500">Ventas hoy</p>
        </div>
      </div>

      {/* Ventas reales de los últimos 7 días */}
      <div className="tarjeta-admin p-5 anim-aparicion">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-1">
          <h3 className="font-bold text-gray-800">Ventas de los últimos 7 días</h3>
          <span className="text-xs text-gray-400">Pedidos no cancelados registrados</span>
        </div>
        <p className="text-xs text-gray-500 mb-4">Esta semana llevas ${stats.ventasSemana.toLocaleString('es-MX', { maximumFractionDigits: 0 })} en ventas.</p>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={serieVentas} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={paleta.rejilla} vertical={false} />
            <XAxis dataKey="dia" tick={{ fill: paleta.textoSuave, fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: paleta.textoSuave, fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip
              formatter={(v) => [`$${Number(v ?? 0).toLocaleString('es-MX')}`, 'Ventas']}
              contentStyle={{ borderRadius: 12, border: '1px solid #f3f4f6', fontSize: 13 }}
              cursor={{ fill: paleta.arena }}
            />
            <Bar dataKey="ventas" fill={paleta.verde} radius={[4, 4, 0, 0]} maxBarSize={42} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Vincular con Alexa: mismo inicio de sesión que el cliente */}
      <VincularAlexa />

      {/* Alertas rápidas */}
      {(stats.reembolsosPendientes > 0 || stats.quejasPendientes > 0 || stats.resenasPendientes > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 lista-escalonada">
          {stats.reembolsosPendientes > 0 && (
            <Link to="/empleado/reembolsos" className="flex items-center gap-3 bg-amber-50 border border-amber-100 rounded-xl p-3 hover:bg-amber-100 transition-colors">
              <RotateCcw size={18} className="text-amber-600" />
              <div>
                <p className="text-sm font-semibold text-amber-800">{stats.reembolsosPendientes} reembolso{stats.reembolsosPendientes > 1 ? 's' : ''}</p>
                <p className="text-xs text-amber-600">Pendientes de revisión</p>
              </div>
            </Link>
          )}
          {stats.quejasPendientes > 0 && (
            <Link to="/empleado/quejas" className="flex items-center gap-3 bg-red-50 border border-red-100 rounded-xl p-3 hover:bg-red-100 transition-colors">
              <MessageSquareWarning size={18} className="text-red-600" />
              <div>
                <p className="text-sm font-semibold text-red-800">{stats.quejasPendientes} queja{stats.quejasPendientes > 1 ? 's' : ''}</p>
                <p className="text-xs text-red-600">Sin responder</p>
              </div>
            </Link>
          )}
          {stats.resenasPendientes > 0 && (
            <Link to="/empleado/resenas" className="flex items-center gap-3 bg-blue-50 border border-blue-100 rounded-xl p-3 hover:bg-blue-100 transition-colors">
              <Star size={18} className="text-blue-600" />
              <div>
                <p className="text-sm font-semibold text-blue-800">{stats.resenasPendientes} reseña{stats.resenasPendientes > 1 ? 's' : ''}</p>
                <p className="text-xs text-blue-600">Pendientes de moderación</p>
              </div>
            </Link>
          )}
        </div>
      )}

      {/* Promociones activas */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-gray-800">Promociones activas</h3>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-pier-verde/10 text-pier-verde font-bold">{promos.length}</span>
          </div>
          <Link to="/empleado/promociones" className="text-xs text-pier-verde hover:text-pier-verde-oscuro font-medium flex items-center gap-1">
            Gestionar <ArrowRight size={12} />
          </Link>
        </div>
        {promos.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">Sin promociones activas</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-gray-100">
            {promos.map(promo => {
              const style = getPromoStyle(promo.tipo);
              const timeLeft = getTimeLeft(promo);
              return (
                <div key={promo.id} className="flex items-center gap-3 px-4 py-3">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${style.badge}`}>
                    <style.Icon size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">{promo.producto_nombre || promo.titulo_banner || promo.nombre_temporada || 'Promoción'}</p>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${style.badge}`}>{getPromoDetail(promo)}</span>
                      {timeLeft && <span className="text-[10px] text-gray-400 flex items-center gap-0.5"><Timer size={9} />{timeLeft}</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pedidos recientes */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 className="font-bold text-gray-800">Pedidos recientes</h3>
          <Link to="/empleado/pedidos" className="text-xs text-pier-verde hover:text-pier-verde-oscuro font-medium flex items-center gap-1">
            Ver todos <ArrowRight size={12} />
          </Link>
        </div>
        {recientes.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">Sin pedidos recientes</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {recientes.map(pedido => {
              const est = getEstadoStyle(pedido.estado);
              return (
                <div key={pedido.id} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors">
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{pedido.numero}</p>
                    <p className="text-xs text-gray-400">{pedido.cliente_nombre} {pedido.cliente_apellido} · {new Date(pedido.created_at).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="text-sm font-bold text-gray-800">${parseFloat(pedido.total).toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</p>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${est.color}`}>
                      <span className={`w-1 h-1 rounded-full ${est.dot}`} />{est.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Accesos rápidos */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <h3 className="font-bold text-gray-800 mb-4">Accesos rápidos</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 lista-escalonada">
          {[
            { to: '/empleado/categorias', icon: Tags, label: 'Categorías', color: 'bg-pier-verde/10 text-pier-verde' },
            { to: '/empleado/productos', icon: Package, label: 'Productos', color: 'bg-blue-50 text-blue-600' },
            { to: '/empleado/promociones', icon: Megaphone, label: 'Promociones', color: 'bg-pier-dorado/10 text-pier-dorado' },
            { to: '/empleado/pedidos', icon: ClipboardList, label: 'Pedidos', color: 'bg-yellow-50 text-yellow-600' },
            { to: '/empleado/reembolsos', icon: RotateCcw, label: 'Reembolsos', color: 'bg-amber-50 text-amber-600' },
            { to: '/empleado/reportes', icon: TrendingUp, label: 'Reportes', color: 'bg-purple-50 text-purple-600' },
          ].map((item, i) => (
            <Link key={i} to={item.to}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-100 hover:border-pier-verde/30 hover:shadow-md hover:-translate-y-0.5 transition-all group presionable">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${item.color.split(' ')[0]}`}>
                <item.icon size={20} className={item.color.split(' ')[1]} />
              </div>
              <p className="text-xs font-medium text-gray-600 group-hover:text-pier-verde transition-colors">{item.label}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
