import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Package,
  ClipboardList,
  Clock,
  Check,
  TrendingUp,
  Star,
  RotateCcw,
  MessageSquareWarning,
  Bell,
  ArrowRight,
  DollarSign,
  Users,
  Tags,
  AlertTriangle,
  Megaphone,
  Zap,
  Leaf,
  Sparkles,
  Gift,
  Timer
} from 'lucide-react';

// Datos mock del dashboard (resumen de todos los módulos)
const estadisticas = {
  pedidosPendientes: 5,
  pedidosEnPreparacion: 3,
  pedidosListos: 2,
  pedidosCompletadosHoy: 12,
  ventasHoy: 4850,
  ventasSemana: 23840,
  reembolsosPendientes: 2,
  quejasPendientes: 1,
  resenasPendientes: 2,
  productosActivos: 29,
  categoriasActivas: 5,
  promocionesActivas: 2,
};

const promocionesActivas = [
  { tipo: 'relampago', nombre: 'Cheesecake Oreo', detalle: '25% OFF', badge: 'bg-orange-50 text-orange-600', icon: Zap, tiempoRestante: '18h 45m' },
  { tipo: 'temporada', nombre: 'Rosca de Reyes', detalle: 'Temporada', badge: 'bg-green-50 text-green-600', icon: Leaf, tiempoRestante: null },
  { tipo: 'nuevo', nombre: 'Cheesecake Maracuyá', detalle: 'Nuevo', badge: 'bg-purple-50 text-purple-600', icon: Sparkles, tiempoRestante: '11 días' },
  { tipo: 'banner', nombre: 'Semana del Tres Leches', detalle: 'TRESLECHES20', badge: 'bg-pier-dorado/10 text-pier-dorado', icon: Gift, tiempoRestante: '5 días' },
];

const pedidosRecientes = [
  { numero: 'PIER-0058', cliente: 'María García', total: 460, estado: 'pendiente', hora: '2:30 PM' },
  { numero: 'PIER-0057', cliente: 'Carlos Hernández', total: 430, estado: 'en_preparacion', hora: '12:00 PM' },
  { numero: 'PIER-0056', cliente: 'Ana Martínez', total: 430, estado: 'listo', hora: '9:00 AM' },
  { numero: 'PIER-0055', cliente: 'Roberto Sánchez', total: 245, estado: 'completado', hora: '10:00 AM' },
];

const productosMasVendidos = [
  { nombre: 'Cheesecake Oreo', vendidos: 8, categoria: 'Cheesecakes' },
  { nombre: 'Tres Leches Durazno', vendidos: 7, categoria: 'Pasteles' },
  { nombre: 'Chocoflan', vendidos: 6, categoria: 'Postres' },
  { nombre: 'Frappe Moka', vendidos: 12, categoria: 'Cafetería' },
];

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

  return (
    <div className="space-y-6">
      {/* Bienvenida */}
      <div className="bg-gradient-to-r from-pier-verde to-pier-verde-oscuro rounded-2xl p-6 text-white">
        <h2 className="text-2xl font-bold mb-1">
          Buen día, {user?.nombre?.split(' ')[0] || 'Empleado'}
        </h2>
        <p className="text-white/80 text-sm">
          Tienes {estadisticas.pedidosPendientes} pedidos pendientes y {estadisticas.reembolsosPendientes} reembolsos por revisar hoy.
        </p>
      </div>

      {/* KPIs principales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/empleado/pedidos" className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm hover:shadow-md hover:border-pier-verde/30 transition-all group">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-yellow-50 rounded-lg flex items-center justify-center">
              <Clock size={20} className="text-yellow-600" />
            </div>
            <ArrowRight size={16} className="text-gray-300 group-hover:text-pier-verde transition-colors" />
          </div>
          <p className="text-2xl font-bold text-gray-800">{estadisticas.pedidosPendientes}</p>
          <p className="text-xs text-gray-500">Pedidos pendientes</p>
        </Link>

        <Link to="/empleado/pedidos" className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm hover:shadow-md hover:border-pier-verde/30 transition-all group">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
              <Package size={20} className="text-blue-600" />
            </div>
            <ArrowRight size={16} className="text-gray-300 group-hover:text-pier-verde transition-colors" />
          </div>
          <p className="text-2xl font-bold text-gray-800">{estadisticas.pedidosEnPreparacion}</p>
          <p className="text-xs text-gray-500">En preparación</p>
        </Link>

        <Link to="/empleado/pedidos" className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm hover:shadow-md hover:border-pier-verde/30 transition-all group">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
              <Check size={20} className="text-green-600" />
            </div>
            <ArrowRight size={16} className="text-gray-300 group-hover:text-pier-verde transition-colors" />
          </div>
          <p className="text-2xl font-bold text-gray-800">{estadisticas.pedidosListos}</p>
          <p className="text-xs text-gray-500">Listos para recoger</p>
        </Link>

        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-pier-verde/10 rounded-lg flex items-center justify-center">
              <DollarSign size={20} className="text-pier-verde" />
            </div>
            <span className="text-xs text-green-600 font-medium flex items-center gap-0.5">
              <TrendingUp size={12} /> +12%
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-800">${estadisticas.ventasHoy.toLocaleString('es-MX')}</p>
          <p className="text-xs text-gray-500">Ventas hoy</p>
        </div>
      </div>

      {/* Alertas rápidas */}
      {(estadisticas.reembolsosPendientes > 0 || estadisticas.quejasPendientes > 0 || estadisticas.resenasPendientes > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {estadisticas.reembolsosPendientes > 0 && (
            <Link to="/empleado/reembolsos" className="flex items-center gap-3 bg-amber-50 border border-amber-100 rounded-xl p-3 hover:bg-amber-100 transition-colors">
              <RotateCcw size={18} className="text-amber-600" />
              <div>
                <p className="text-sm font-semibold text-amber-800">{estadisticas.reembolsosPendientes} reembolso{estadisticas.reembolsosPendientes > 1 ? 's' : ''}</p>
                <p className="text-xs text-amber-600">Pendientes de revisión</p>
              </div>
            </Link>
          )}
          {estadisticas.quejasPendientes > 0 && (
            <Link to="/empleado/quejas" className="flex items-center gap-3 bg-red-50 border border-red-100 rounded-xl p-3 hover:bg-red-100 transition-colors">
              <MessageSquareWarning size={18} className="text-red-600" />
              <div>
                <p className="text-sm font-semibold text-red-800">{estadisticas.quejasPendientes} queja{estadisticas.quejasPendientes > 1 ? 's' : ''}</p>
                <p className="text-xs text-red-600">Sin responder</p>
              </div>
            </Link>
          )}
          {estadisticas.resenasPendientes > 0 && (
            <Link to="/empleado/resenas" className="flex items-center gap-3 bg-blue-50 border border-blue-100 rounded-xl p-3 hover:bg-blue-100 transition-colors">
              <Star size={18} className="text-blue-600" />
              <div>
                <p className="text-sm font-semibold text-blue-800">{estadisticas.resenasPendientes} reseña{estadisticas.resenasPendientes > 1 ? 's' : ''}</p>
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
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-pier-verde/10 text-pier-verde font-bold">{promocionesActivas.length}</span>
          </div>
          <Link to="/empleado/promociones" className="text-xs text-pier-verde hover:text-pier-verde-oscuro font-medium flex items-center gap-1">
            Gestionar <ArrowRight size={12} />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-gray-100">
          {promocionesActivas.map((promo, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${promo.badge}`}>
                <promo.icon size={16} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-800 truncate">{promo.nombre}</p>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${promo.badge}`}>{promo.detalle}</span>
                  {promo.tiempoRestante && (
                    <span className="text-[10px] text-gray-400 flex items-center gap-0.5"><Timer size={9} />{promo.tiempoRestante}</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pedidos recientes */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-800">Pedidos recientes</h3>
            <Link to="/empleado/pedidos" className="text-xs text-pier-verde hover:text-pier-verde-oscuro font-medium flex items-center gap-1">
              Ver todos <ArrowRight size={12} />
            </Link>
          </div>
          <div className="divide-y divide-gray-50">
            {pedidosRecientes.map((pedido, i) => {
              const est = getEstadoStyle(pedido.estado);
              return (
                <div key={i} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors">
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{pedido.numero}</p>
                    <p className="text-xs text-gray-400">{pedido.cliente} · {pedido.hora}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="text-sm font-bold text-gray-800">${pedido.total}</p>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${est.color}`}>
                      <span className={`w-1 h-1 rounded-full ${est.dot}`} />{est.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Productos más vendidos hoy */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-800">Más vendidos hoy</h3>
            <Link to="/empleado/reportes" className="text-xs text-pier-verde hover:text-pier-verde-oscuro font-medium flex items-center gap-1">
              Ver reportes <ArrowRight size={12} />
            </Link>
          </div>
          <div className="divide-y divide-gray-50">
            {productosMasVendidos.map((prod, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-3">
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                    i === 0 ? 'bg-pier-dorado/20 text-pier-dorado' : 'bg-gray-100 text-gray-500'
                  }`}>{i + 1}</span>
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{prod.nombre}</p>
                    <p className="text-xs text-gray-400">{prod.categoria}</p>
                  </div>
                </div>
                <span className="text-sm font-bold text-gray-700">{prod.vendidos} uds.</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Accesos rápidos */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <h3 className="font-bold text-gray-800 mb-4">Accesos rápidos</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {[
            { to: '/empleado/categorias', icon: Tags, label: 'Categorías', color: 'bg-pier-verde/10 text-pier-verde' },
            { to: '/empleado/productos', icon: Package, label: 'Productos', color: 'bg-blue-50 text-blue-600' },
            { to: '/empleado/promociones', icon: Megaphone, label: 'Promociones', color: 'bg-pier-dorado/10 text-pier-dorado' },
            { to: '/empleado/pedidos', icon: ClipboardList, label: 'Pedidos', color: 'bg-yellow-50 text-yellow-600' },
            { to: '/empleado/reembolsos', icon: RotateCcw, label: 'Reembolsos', color: 'bg-amber-50 text-amber-600' },
            { to: '/empleado/reportes', icon: TrendingUp, label: 'Reportes', color: 'bg-purple-50 text-purple-600' },
          ].map((item, i) => (
            <Link key={i} to={item.to}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-100 hover:border-pier-verde/30 hover:shadow-md transition-all group">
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