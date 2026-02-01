import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  ShoppingCart, 
  Package, 
  Heart, 
  Clock, 
  TrendingUp, 
  Star,
  ArrowRight,
  Bell
} from 'lucide-react';

export default function DashboardCliente() {
  const { user } = useAuth();
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());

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

  // Datos mock
  const estadisticas = [
    {
      titulo: 'Pedidos Totales',
      valor: '12',
      icono: Package,
      color: 'from-pier-verde to-pier-verde-oscuro',
      bgLight: 'bg-pier-verde/10',
      textColor: 'text-pier-verde',
      cambio: '+3 este mes'
    },
    {
      titulo: 'Pedidos Pendientes',
      valor: '2',
      icono: Clock,
      color: 'from-pier-dorado to-pier-dorado-oscuro',
      bgLight: 'bg-pier-dorado/10',
      textColor: 'text-pier-dorado-oscuro',
      cambio: 'Listos para recoger'
    },
    {
      titulo: 'Favoritos',
      valor: '8',
      icono: Heart,
      color: 'from-red-400 to-red-500',
      bgLight: 'bg-red-50',
      textColor: 'text-red-500',
      cambio: 'Productos guardados'
    },
    {
      titulo: 'Puntos Acumulados',
      valor: '450',
      icono: Star,
      color: 'from-yellow-400 to-yellow-500',
      bgLight: 'bg-yellow-50',
      textColor: 'text-yellow-600',
      cambio: '+50 próximo nivel'
    },
  ];

  const pedidosRecientes = [
    {
      id: 'PIER-0042',
      producto: 'Pastel Tres Leches',
      estado: 'preparando',
      fecha: '30 Ene 2025',
      total: '$400'
    },
    {
      id: 'PIER-0038',
      producto: 'Cheesecake de Oreo',
      estado: 'listo',
      fecha: '28 Ene 2025',
      total: '$430'
    },
    {
      id: 'PIER-0035',
      producto: 'Chocoflan Grande',
      estado: 'entregado',
      fecha: '25 Ene 2025',
      total: '$380'
    },
  ];

  const accionesRapidas = [
    {
      titulo: 'Ver Productos',
      descripcion: 'Explora nuestro catálogo',
      icono: ShoppingCart,
      link: '/productos',
      color: 'bg-pier-verde'
    },
    {
      titulo: 'Mis Pedidos',
      descripcion: 'Revisa el estado',
      icono: Package,
      link: '/cliente/pedidos',
      color: 'bg-pier-dorado'
    },
    {
      titulo: 'Favoritos',
      descripcion: 'Tus productos guardados',
      icono: Heart,
      link: '/cliente/favoritos',
      color: 'bg-red-500'
    },
    {
      titulo: 'Notificaciones',
      descripcion: '2 sin leer',
      icono: Bell,
      link: '/cliente/notificaciones',
      color: 'bg-blue-500'
    },
  ];

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case 'preparando':
        return <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">Preparando</span>;
      case 'listo':
        return <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold">Listo para recoger</span>;
      case 'entregado':
        return <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-semibold">Entregado</span>;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Hero de bienvenida */}
        <div 
          data-section="hero"
          className={`bg-gradient-to-r from-pier-verde via-pier-verde-oscuro to-pier-verde rounded-3xl p-8 md:p-12 text-white mb-8 relative overflow-hidden transition-all duration-700 ${
            visibleSections.has('hero') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          {/* Decoración de fondo */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-pier-dorado/20 rounded-full translate-y-1/2 -translate-x-1/2"></div>
          
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-4xl">👋</span>
              <h1 className="text-3xl md:text-4xl font-heading font-bold">
                ¡Bienvenido, {user?.nombre || 'Cliente'}!
              </h1>
            </div>
            <p className="text-pier-arena text-lg max-w-xl">
              Explora nuestros deliciosos productos artesanales y endulza tus momentos especiales.
            </p>
          </div>
        </div>

        {/* Estadísticas */}
        <div 
          data-section="stats"
          className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 transition-all duration-700 ${
            visibleSections.has('stats') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          {estadisticas.map((stat, index) => {
            const Icon = stat.icono;
            return (
              <div
                key={index}
                className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
                style={{ transitionDelay: `${index * 100}ms` }}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-14 h-14 ${stat.bgLight} rounded-xl flex items-center justify-center`}>
                    <Icon className={`h-7 w-7 ${stat.textColor}`} />
                  </div>
                  <div className="text-right">
                    <span className="text-3xl font-bold text-gray-900">{stat.valor}</span>
                  </div>
                </div>
                <h3 className="text-sm font-semibold text-gray-600">{stat.titulo}</h3>
                <p className="text-xs text-gray-400 mt-1">{stat.cambio}</p>
              </div>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Pedidos Recientes */}
          <div 
            data-section="pedidos"
            className={`lg:col-span-2 bg-white rounded-2xl shadow-lg p-6 transition-all duration-700 ${
              visibleSections.has('pedidos') ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10'
            }`}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-pier-verde-oscuro">Pedidos Recientes</h2>
              <Link 
                to="/cliente/pedidos"
                className="text-pier-verde hover:text-pier-verde-oscuro font-medium text-sm flex items-center gap-1 transition-colors"
              >
                Ver todos
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="space-y-4">
              {pedidosRecientes.map((pedido, index) => (
                <div 
                  key={pedido.id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-pier-arena/30 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-pier-verde to-pier-verde-oscuro rounded-xl flex items-center justify-center text-white">
                      <Package size={20} />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">{pedido.producto}</p>
                      <p className="text-sm text-gray-500">#{pedido.id} • {pedido.fecha}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    {getEstadoBadge(pedido.estado)}
                    <span className="font-bold text-pier-verde">{pedido.total}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Acciones Rápidas */}
          <div 
            data-section="acciones"
            className={`bg-white rounded-2xl shadow-lg p-6 transition-all duration-700 ${
              visibleSections.has('acciones') ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-10'
            }`}
          >
            <h2 className="text-xl font-bold text-pier-verde-oscuro mb-6">Acciones Rápidas</h2>
            
            <div className="space-y-3">
              {accionesRapidas.map((accion, index) => {
                const Icon = accion.icono;
                return (
                  <Link
                    key={index}
                    to={accion.link}
                    className="flex items-center gap-4 p-4 rounded-xl hover:bg-gray-50 transition-colors group"
                  >
                    <div className={`w-12 h-12 ${accion.color} rounded-xl flex items-center justify-center text-white group-hover:scale-110 transition-transform`}>
                      <Icon size={20} />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-800 group-hover:text-pier-verde transition-colors">
                        {accion.titulo}
                      </p>
                      <p className="text-sm text-gray-500">{accion.descripcion}</p>
                    </div>
                    <ArrowRight size={18} className="text-gray-400 group-hover:text-pier-verde group-hover:translate-x-1 transition-all" />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Banner promocional */}
        <div 
          data-section="promo"
          className={`mt-8 bg-gradient-to-r from-pier-dorado via-pier-dorado-oscuro to-pier-dorado rounded-2xl p-8 text-white relative overflow-hidden transition-all duration-700 ${
            visibleSections.has('promo') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <div className="absolute right-0 top-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp size={24} />
                <span className="text-sm font-semibold bg-white/20 px-3 py-1 rounded-full">Promoción</span>
              </div>
              <h3 className="text-2xl font-bold mb-2">¡20% de descuento en Tres Leches!</h3>
              <p className="text-white/80">Válido este fin de semana. No te lo pierdas.</p>
            </div>
            <Link
              to="/productos"
              className="bg-white text-pier-dorado-oscuro px-8 py-3 rounded-full font-bold hover:bg-pier-arena hover:scale-105 transition-all shadow-lg"
            >
              Ver Productos
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}