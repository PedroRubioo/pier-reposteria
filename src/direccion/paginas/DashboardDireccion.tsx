import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  Building2, 
  LogOut, 
  TrendingUp, 
  TrendingDown,
  Users, 
  ShoppingBag, 
  DollarSign,
  Package,
  Bell,
  Settings,
  BarChart3,
  PieChart,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
  Wallet,
  Target,
  Activity,
  FileText,
  Shield,
  Store,
  CreditCard,
  RefreshCw,
  Download,
  Filter,
  MoreVertical,
  Eye,
  UserCheck,
  UserX,
  Percent,
  Award,
  Zap
} from 'lucide-react';

// Interfaces
interface MetricaKPI {
  titulo: string;
  valor: string;
  cambio: number;
  icono: React.ElementType;
  color: string;
  bgColor: string;
  meta?: string;
  progreso?: number;
}

interface Alerta {
  id: number;
  tipo: 'critica' | 'advertencia' | 'info';
  mensaje: string;
  tiempo: string;
  accion?: string;
}

interface ActividadReciente {
  id: number;
  tipo: 'venta' | 'usuario' | 'pedido' | 'sistema';
  descripcion: string;
  tiempo: string;
  monto?: string;
}

export default function DashboardDireccion() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const [periodoSeleccionado, setPeriodoSeleccionado] = useState<'hoy' | 'semana' | 'mes' | 'año'>('mes');
  const [mostrarNotificaciones, setMostrarNotificaciones] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const sectionId = entry.target.getAttribute('data-section');
            if (sectionId) {
              setVisibleSections((prev) => new Set([...prev, sectionId]));
            }
          }
        });
      },
      { threshold: 0.1 }
    );

    const sections = document.querySelectorAll('[data-section]');
    sections.forEach((section) => observer.observe(section));

    return () => observer.disconnect();
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // KPIs Ejecutivos Principales
  const kpisEjecutivos: MetricaKPI[] = [
    {
      titulo: 'Ingresos Totales',
      valor: '$285,420',
      cambio: 18.5,
      icono: DollarSign,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      meta: '$300,000',
      progreso: 95
    },
    {
      titulo: 'Pedidos del Mes',
      valor: '1,247',
      cambio: 12.3,
      icono: ShoppingBag,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      meta: '1,500',
      progreso: 83
    },
    {
      titulo: 'Clientes Activos',
      valor: '3,842',
      cambio: 8.7,
      icono: Users,
      color: 'text-violet-600',
      bgColor: 'bg-violet-50',
      meta: '4,000',
      progreso: 96
    },
    {
      titulo: 'Ticket Promedio',
      valor: '$228.75',
      cambio: -2.4,
      icono: CreditCard,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50'
    },
  ];

  // Métricas secundarias
  const metricasSecundarias = [
    { titulo: 'Tasa de Conversión', valor: '4.8%', cambio: 0.6, icono: Target },
    { titulo: 'Retención Clientes', valor: '78.5%', cambio: 3.2, icono: UserCheck },
    { titulo: 'NPS Score', valor: '72', cambio: 5, icono: Award },
    { titulo: 'Reembolsos', valor: '1.2%', cambio: -0.3, icono: RefreshCw },
  ];

  // Datos de ventas por período
  const ventasPorDia = [
    { dia: 'Lun', ventas: 12500, pedidos: 45 },
    { dia: 'Mar', ventas: 15800, pedidos: 52 },
    { dia: 'Mié', ventas: 14200, pedidos: 48 },
    { dia: 'Jue', ventas: 18900, pedidos: 63 },
    { dia: 'Vie', ventas: 22400, pedidos: 78 },
    { dia: 'Sáb', ventas: 28500, pedidos: 95 },
    { dia: 'Dom', ventas: 19200, pedidos: 67 },
  ];

  // Top productos
  const topProductos = [
    { nombre: 'Pastel Tres Leches', ventas: 342, ingresos: '$82,080', porcentaje: 28.7 },
    { nombre: 'Cheesecake Oreo', ventas: 256, ingresos: '$110,080', porcentaje: 21.4 },
    { nombre: 'Chocoflan', ventas: 198, ingresos: '$44,550', porcentaje: 16.5 },
    { nombre: 'Pastel Red Velvet', ventas: 167, ingresos: '$80,160', porcentaje: 13.9 },
    { nombre: 'Cheesecake Ferrero', ventas: 134, ingresos: '$65,660', porcentaje: 11.2 },
  ];

  // Alertas del sistema
  const alertas: Alerta[] = [
    { id: 1, tipo: 'critica', mensaje: 'Stock crítico: Harina de trigo (5 kg restantes)', tiempo: 'Hace 30 min', accion: 'Ver inventario' },
    { id: 2, tipo: 'advertencia', mensaje: '3 pedidos pendientes de preparación hace más de 2 horas', tiempo: 'Hace 1 hora', accion: 'Ver pedidos' },
    { id: 3, tipo: 'info', mensaje: 'Meta mensual de ventas alcanzada al 95%', tiempo: 'Hace 2 horas' },
    { id: 4, tipo: 'advertencia', mensaje: '2 reembolsos pendientes de aprobación', tiempo: 'Hace 3 horas', accion: 'Revisar' },
  ];

  // Actividad reciente
  const actividadReciente: ActividadReciente[] = [
    { id: 1, tipo: 'venta', descripcion: 'Pedido #PIER-1892 completado', tiempo: 'Hace 5 min', monto: '$680' },
    { id: 2, tipo: 'usuario', descripcion: 'Nuevo cliente registrado: María González', tiempo: 'Hace 12 min' },
    { id: 3, tipo: 'pedido', descripcion: 'Pedido #PIER-1891 en preparación', tiempo: 'Hace 18 min', monto: '$450' },
    { id: 4, tipo: 'venta', descripcion: 'Pago confirmado: Pedido #PIER-1890', tiempo: 'Hace 25 min', monto: '$1,200' },
    { id: 5, tipo: 'sistema', descripcion: 'Respaldo automático completado', tiempo: 'Hace 1 hora' },
  ];

  // Empleados activos
  const empleadosActivos = [
    { nombre: 'Ana Martínez', rol: 'Repostera', estado: 'activo', pedidosHoy: 12 },
    { nombre: 'Carlos López', rol: 'Atención', estado: 'activo', pedidosHoy: 8 },
    { nombre: 'Laura Sánchez', rol: 'Repostera', estado: 'break', pedidosHoy: 15 },
  ];

  // Calcular máximo para la gráfica
  const maxVentas = Math.max(...ventasPorDia.map(d => d.ventas));

  const getAlertaIcon = (tipo: Alerta['tipo']) => {
    switch (tipo) {
      case 'critica': return <XCircle size={18} className="text-red-500" />;
      case 'advertencia': return <AlertTriangle size={18} className="text-amber-500" />;
      case 'info': return <CheckCircle2 size={18} className="text-blue-500" />;
    }
  };

  const getAlertaBg = (tipo: Alerta['tipo']) => {
    switch (tipo) {
      case 'critica': return 'bg-red-50 border-red-200';
      case 'advertencia': return 'bg-amber-50 border-amber-200';
      case 'info': return 'bg-blue-50 border-blue-200';
    }
  };

  const getActividadIcon = (tipo: ActividadReciente['tipo']) => {
    switch (tipo) {
      case 'venta': return <DollarSign size={16} className="text-emerald-500" />;
      case 'usuario': return <Users size={16} className="text-violet-500" />;
      case 'pedido': return <Package size={16} className="text-blue-500" />;
      case 'sistema': return <Settings size={16} className="text-gray-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Ejecutivo */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-[1600px] mx-auto px-6">
          <div className="flex justify-between items-center h-16">
            {/* Logo y título */}
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-gradient-to-br from-slate-700 to-slate-900 rounded-xl flex items-center justify-center shadow-lg">
                <Building2 size={22} className="text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900">Pier Repostería</h1>
                <p className="text-xs text-slate-500 font-medium">Panel de Dirección General</p>
              </div>
            </div>
            
            {/* Acciones del header */}
            <div className="flex items-center gap-3">
              {/* Selector de período */}
              <div className="hidden md:flex items-center bg-gray-100 rounded-lg p-1">
                {(['hoy', 'semana', 'mes', 'año'] as const).map((periodo) => (
                  <button
                    key={periodo}
                    onClick={() => setPeriodoSeleccionado(periodo)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                      periodoSeleccionado === periodo
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    {periodo.charAt(0).toUpperCase() + periodo.slice(1)}
                  </button>
                ))}
              </div>

              {/* Notificaciones */}
              <button 
                onClick={() => setMostrarNotificaciones(!mostrarNotificaciones)}
                className="relative p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Bell size={20} />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
              </button>

              {/* Configuración */}
              <Link 
                to="/direccion/configuracion"
                className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Settings size={20} />
              </Link>

              {/* Perfil y logout */}
              <div className="flex items-center gap-3 pl-3 border-l border-gray-200">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-semibold text-gray-900">{user?.nombre} {user?.apellido}</p>
                  <p className="text-xs text-slate-600">Director General</p>
                </div>
                <div className="w-10 h-10 bg-gradient-to-br from-slate-600 to-slate-800 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                  {user?.nombre?.charAt(0)}{user?.apellido?.charAt(0)}
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Cerrar sesión"
                >
                  <LogOut size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="max-w-[1600px] mx-auto px-6 py-6">
        {/* Saludo y resumen */}
        <div 
          data-section="hero"
          className={`mb-6 transition-all duration-700 ${
            visibleSections.has('hero') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                Buenos días, {user?.nombre?.split(' ')[0] || 'Director'}
              </h2>
              <p className="text-gray-500 mt-1">
                Resumen ejecutivo del negocio • {new Date().toLocaleDateString('es-MX', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                <Download size={16} />
                Exportar Reporte
              </button>
              <button className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-medium hover:bg-slate-700 transition-colors">
                <BarChart3 size={16} />
                Ver Análisis
              </button>
            </div>
          </div>
        </div>

        {/* KPIs Principales */}
        <div 
          data-section="kpis"
          className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 transition-all duration-700 ${
            visibleSections.has('kpis') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          {kpisEjecutivos.map((kpi, index) => {
            const Icon = kpi.icono;
            return (
              <div
                key={index}
                className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-all"
                style={{ transitionDelay: `${index * 50}ms` }}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className={`w-11 h-11 ${kpi.bgColor} rounded-xl flex items-center justify-center`}>
                    <Icon size={22} className={kpi.color} />
                  </div>
                  <div className={`flex items-center gap-1 text-sm font-medium ${
                    kpi.cambio >= 0 ? 'text-emerald-600' : 'text-red-500'
                  }`}>
                    {kpi.cambio >= 0 ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                    {Math.abs(kpi.cambio)}%
                  </div>
                </div>
                <p className="text-2xl font-bold text-gray-900 mb-1">{kpi.valor}</p>
                <p className="text-sm text-gray-500">{kpi.titulo}</p>
                
                {kpi.progreso && (
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                      <span>Meta: {kpi.meta}</span>
                      <span>{kpi.progreso}%</span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ${
                          kpi.progreso >= 90 ? 'bg-emerald-500' : kpi.progreso >= 70 ? 'bg-amber-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${kpi.progreso}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Métricas secundarias */}
        <div 
          data-section="metricas-secundarias"
          className={`grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6 transition-all duration-700 ${
            visibleSections.has('metricas-secundarias') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          {metricasSecundarias.map((metrica, index) => {
            const Icon = metrica.icono;
            return (
              <div
                key={index}
                className="bg-white rounded-lg px-4 py-3 shadow-sm border border-gray-100 flex items-center gap-3"
              >
                <div className="w-9 h-9 bg-gray-100 rounded-lg flex items-center justify-center">
                  <Icon size={18} className="text-gray-600" />
                </div>
                <div className="flex-1">
                  <p className="text-lg font-bold text-gray-900">{metrica.valor}</p>
                  <p className="text-xs text-gray-500">{metrica.titulo}</p>
                </div>
                <div className={`text-xs font-medium ${
                  metrica.cambio >= 0 ? 'text-emerald-600' : 'text-red-500'
                }`}>
                  {metrica.cambio >= 0 ? '+' : ''}{metrica.cambio}%
                </div>
              </div>
            );
          })}
        </div>

        {/* Grid principal */}
        <div className="grid lg:grid-cols-3 gap-6 mb-6">
          {/* Gráfica de ventas */}
          <div 
            data-section="grafica"
            className={`lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-5 transition-all duration-700 ${
              visibleSections.has('grafica') ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10'
            }`}
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Ventas de la Semana</h3>
                <p className="text-sm text-gray-500">Comparativa de ingresos diarios</p>
              </div>
              <div className="flex items-center gap-2">
                <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                  <Filter size={16} className="text-gray-500" />
                </button>
                <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                  <MoreVertical size={16} className="text-gray-500" />
                </button>
              </div>
            </div>

            {/* Gráfica de barras simple */}
            <div className="flex items-end justify-between gap-2 h-48 mb-4">
              {ventasPorDia.map((dia, index) => (
                <div key={index} className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-full relative flex flex-col items-center">
                    <span className="text-xs font-medium text-gray-700 mb-1">
                      ${(dia.ventas / 1000).toFixed(1)}k
                    </span>
                    <div 
                      className={`w-full rounded-t-lg transition-all duration-1000 ${
                        index === 5 ? 'bg-emerald-500' : 'bg-slate-200 hover:bg-slate-300'
                      }`}
                      style={{ 
                        height: `${(dia.ventas / maxVentas) * 140}px`,
                        transitionDelay: `${index * 100}ms`
                      }}
                    />
                  </div>
                  <span className="text-xs text-gray-500">{dia.dia}</span>
                </div>
              ))}
            </div>

            {/* Resumen de la gráfica */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-gray-100">
              <div>
                <p className="text-2xl font-bold text-gray-900">$131,500</p>
                <p className="text-xs text-gray-500">Total semanal</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">448</p>
                <p className="text-xs text-gray-500">Pedidos totales</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-emerald-600">+23.5%</p>
                <p className="text-xs text-gray-500">vs semana anterior</p>
              </div>
            </div>
          </div>

          {/* Alertas y acciones */}
          <div 
            data-section="alertas"
            className={`bg-white rounded-xl shadow-sm border border-gray-100 p-5 transition-all duration-700 ${
              visibleSections.has('alertas') ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-10'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Alertas del Sistema</h3>
              <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-medium rounded-full">
                {alertas.filter(a => a.tipo === 'critica').length} críticas
              </span>
            </div>

            <div className="space-y-3">
              {alertas.map((alerta) => (
                <div 
                  key={alerta.id}
                  className={`p-3 rounded-lg border ${getAlertaBg(alerta.tipo)}`}
                >
                  <div className="flex items-start gap-3">
                    {getAlertaIcon(alerta.tipo)}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-800 leading-tight">{alerta.mensaje}</p>
                      <p className="text-xs text-gray-500 mt-1">{alerta.tiempo}</p>
                    </div>
                  </div>
                  {alerta.accion && (
                    <button className="mt-2 text-xs font-medium text-slate-700 hover:text-slate-900 flex items-center gap-1">
                      {alerta.accion}
                      <ChevronRight size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <button className="w-full mt-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-gray-50 rounded-lg transition-colors">
              Ver todas las alertas
            </button>
          </div>
        </div>

        {/* Segunda fila: Top productos y Actividad */}
        <div className="grid lg:grid-cols-3 gap-6 mb-6">
          {/* Top productos */}
          <div 
            data-section="productos"
            className={`lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-5 transition-all duration-700 ${
              visibleSections.has('productos') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Productos Más Vendidos</h3>
                <p className="text-sm text-gray-500">Ranking del mes actual</p>
              </div>
              <Link 
                to="/direccion/reportes/productos"
                className="text-sm font-medium text-slate-600 hover:text-slate-800 flex items-center gap-1"
              >
                Ver reporte completo
                <ChevronRight size={16} />
              </Link>
            </div>

            <div className="space-y-3">
              {topProductos.map((producto, index) => (
                <div 
                  key={index}
                  className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${
                    index === 0 ? 'bg-amber-100 text-amber-700' :
                    index === 1 ? 'bg-gray-200 text-gray-700' :
                    index === 2 ? 'bg-orange-100 text-orange-700' :
                    'bg-gray-100 text-gray-500'
                  }`}>
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{producto.nombre}</p>
                    <p className="text-xs text-gray-500">{producto.ventas} unidades vendidas</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-gray-900">{producto.ingresos}</p>
                    <div className="flex items-center gap-2 justify-end">
                      <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-slate-600 rounded-full"
                          style={{ width: `${producto.porcentaje}%` }}
                        />
                      </div>
                      <span className="text-xs text-gray-500">{producto.porcentaje}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Actividad reciente */}
          <div 
            data-section="actividad"
            className={`bg-white rounded-xl shadow-sm border border-gray-100 p-5 transition-all duration-700 ${
              visibleSections.has('actividad') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Actividad Reciente</h3>
              <button className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                <RefreshCw size={14} className="text-gray-500" />
              </button>
            </div>

            <div className="space-y-4">
              {actividadReciente.map((actividad) => (
                <div key={actividad.id} className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                    {getActividadIcon(actividad.tipo)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800">{actividad.descripcion}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-gray-400">{actividad.tiempo}</span>
                      {actividad.monto && (
                        <span className="text-xs font-medium text-emerald-600">{actividad.monto}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button className="w-full mt-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-gray-50 rounded-lg transition-colors">
              Ver historial completo
            </button>
          </div>
        </div>

        {/* Tercera fila: Accesos rápidos */}
        <div 
          data-section="accesos"
          className={`transition-all duration-700 ${
            visibleSections.has('accesos') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <h3 className="text-lg font-bold text-gray-900 mb-4">Accesos Rápidos</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {[
              { titulo: 'Reportes', icono: BarChart3, color: 'bg-blue-500', link: '/direccion/reportes' },
              { titulo: 'Usuarios', icono: Users, color: 'bg-violet-500', link: '/direccion/usuarios' },
              { titulo: 'Finanzas', icono: Wallet, color: 'bg-emerald-500', link: '/direccion/finanzas' },
              { titulo: 'Inventario', icono: Package, color: 'bg-amber-500', link: '/direccion/inventario' },
              { titulo: 'Configuración', icono: Settings, color: 'bg-gray-600', link: '/direccion/configuracion' },
              { titulo: 'Seguridad', icono: Shield, color: 'bg-red-500', link: '/direccion/seguridad' },
            ].map((acceso, index) => {
              const Icon = acceso.icono;
              return (
                <Link
                  key={index}
                  to={acceso.link}
                  className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 hover:shadow-md hover:-translate-y-0.5 transition-all group"
                >
                  <div className={`w-10 h-10 ${acceso.color} rounded-xl flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                    <Icon size={20} className="text-white" />
                  </div>
                  <p className="font-medium text-gray-900 text-sm">{acceso.titulo}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}