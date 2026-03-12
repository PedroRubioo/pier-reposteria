import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, Clock, Check, ChefHat, MapPin, Eye, ShoppingBag, Calendar, RotateCcw } from 'lucide-react';

interface Pedido {
  id: string;
  fecha: string;
  horaRecoleccion: string;
  estado: 'pendiente' | 'en_preparacion' | 'listo' | 'completado' | 'cancelado';
  items: { nombre: string; cantidad: number; precio: number }[];
  total: number;
}

const MisPedidos: React.FC = () => {
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const [filtroEstado, setFiltroEstado] = useState<string>('todos');
  const [pedidoExpandido, setPedidoExpandido] = useState<string | null>(null);

  // Datos mock de pedidos
  const pedidos: Pedido[] = [
    {
      id: 'PIER-0042',
      fecha: '2025-01-30',
      horaRecoleccion: '14:00',
      estado: 'en_preparacion',
      items: [
        { nombre: 'Pastel Tres Leches Grande', cantidad: 1, precio: 400 },
        { nombre: 'Cheesecake de Oreo', cantidad: 1, precio: 430 },
      ],
      total: 830
    },
    {
      id: 'PIER-0038',
      fecha: '2025-01-28',
      horaRecoleccion: '16:00',
      estado: 'listo',
      items: [
        { nombre: 'Chocoflan Chico', cantidad: 2, precio: 225 },
        { nombre: 'Americano', cantidad: 4, precio: 30 },
      ],
      total: 570
    },
    {
      id: 'PIER-0025',
      fecha: '2025-01-20',
      horaRecoleccion: '11:00',
      estado: 'completado',
      items: [
        { nombre: 'Pastel de Zanahoria Grande', cantidad: 1, precio: 380 },
      ],
      total: 380
    },
    {
      id: 'PIER-0019',
      fecha: '2025-01-15',
      horaRecoleccion: '15:00',
      estado: 'completado',
      items: [
        { nombre: 'Frappe Moka', cantidad: 2, precio: 70 },
        { nombre: 'Cheesecake Ferrero-Nutella', cantidad: 1, precio: 490 },
      ],
      total: 630
    },
    {
      id: 'PIER-0012',
      fecha: '2025-01-10',
      horaRecoleccion: '13:00',
      estado: 'cancelado',
      items: [
        { nombre: 'Pay de Queso con Piña', cantidad: 1, precio: 400 },
      ],
      total: 400
    },
  ];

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

  const getEstadoConfig = (estado: Pedido['estado']) => {
    switch (estado) {
      case 'pendiente':
        return {
          icon: <Clock size={18} />,
          label: 'Pendiente',
          color: 'bg-yellow-100 text-yellow-700 border-yellow-300',
          iconBg: 'bg-yellow-500'
        };
      case 'en_preparacion':
        return {
          icon: <ChefHat size={18} />,
          label: 'En preparación',
          color: 'bg-blue-100 text-blue-700 border-blue-300',
          iconBg: 'bg-blue-500'
        };
      case 'listo':
        return {
          icon: <Package size={18} />,
          label: 'Listo para recoger',
          color: 'bg-green-100 text-green-700 border-green-300',
          iconBg: 'bg-green-500'
        };
      case 'completado':
        return {
          icon: <Check size={18} />,
          label: 'Completado',
          color: 'bg-gray-100 text-gray-600 border-gray-300',
          iconBg: 'bg-gray-500'
        };
      case 'cancelado':
        return {
          icon: <Clock size={18} />,
          label: 'Cancelado',
          color: 'bg-red-100 text-red-600 border-red-300',
          iconBg: 'bg-red-500'
        };
    }
  };

  const formatearFecha = (fechaStr: string) => {
    const fecha = new Date(fechaStr + 'T00:00:00');
    return fecha.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const pedidosFiltrados = filtroEstado === 'todos' 
    ? pedidos 
    : pedidos.filter(p => p.estado === filtroEstado);

  const estadosUnicos = ['todos', 'pendiente', 'en_preparacion', 'listo', 'completado', 'cancelado'];

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      {/* Hero */}
      <section className="bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-12 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
              <Package size={32} className="text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-heading font-bold">Mis Pedidos</h1>
              <p className="text-pier-arena">Revisa el estado de tus pedidos</p>
            </div>
          </div>
        </div>
      </section>

      {/* Filtros */}
      <section className="py-6 -mt-6 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl shadow-xl p-4">
            <div className="flex flex-wrap gap-2 justify-center">
              {estadosUnicos.map(estado => (
                <button
                  key={estado}
                  onClick={() => setFiltroEstado(estado)}
                  className={`px-5 py-2 rounded-full font-semibold capitalize transition-all ${
                    filtroEstado === estado
                      ? 'bg-pier-verde text-white shadow-lg'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {estado === 'todos' ? 'Todos' : getEstadoConfig(estado as Pedido['estado'])?.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Lista de pedidos */}
      <section className="py-8 pb-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {pedidosFiltrados.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl shadow-xl">
              <div className="w-24 h-24 bg-pier-verde/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <ShoppingBag size={48} className="text-pier-verde" />
              </div>
              <h2 className="text-2xl font-bold text-pier-verde-oscuro mb-4">
                No tienes pedidos {filtroEstado !== 'todos' && `con estado "${filtroEstado}"`}
              </h2>
              <p className="text-gray-600 mb-8">
                ¡Explora nuestros productos y haz tu primer pedido!
              </p>
              <Link
                to="/productos"
                className="inline-flex items-center gap-2 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white px-8 py-4 rounded-full font-bold hover:shadow-xl transition-all"
              >
                Ver Productos
              </Link>
            </div>
          ) : (
            <div 
              data-section="pedidos"
              className="space-y-4"
            >
              {pedidosFiltrados.map((pedido, index) => {
                const estadoConfig = getEstadoConfig(pedido.estado);
                const expandido = pedidoExpandido === pedido.id;

                return (
                  <div
                    key={pedido.id}
                    className={`bg-white rounded-2xl shadow-lg overflow-hidden transition-all duration-500 hover:shadow-xl ${
                      visibleSections.has('pedidos')
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-10'
                    }`}
                    style={{ transitionDelay: `${index * 100}ms` }}
                  >
                    {/* Header del pedido */}
                    <div 
                      className="p-6 cursor-pointer hover:bg-gray-50 transition-colors"
                      onClick={() => setPedidoExpandido(expandido ? null : pedido.id)}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 ${estadoConfig.iconBg} rounded-xl flex items-center justify-center text-white`}>
                            {estadoConfig.icon}
                          </div>
                          <div>
                            <p className="font-bold text-pier-verde-oscuro text-lg">
                              Pedido #{pedido.id}
                            </p>
                            <p className="text-gray-500 text-sm flex items-center gap-2">
                              <Calendar size={14} />
                              {formatearFecha(pedido.fecha)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <span className={`px-4 py-2 rounded-full text-sm font-semibold border ${estadoConfig.color}`}>
                            {estadoConfig.label}
                          </span>
                          <p className="font-bold text-xl text-pier-verde">
                            ${pedido.total.toLocaleString('es-MX')}
                          </p>
                          <Eye 
                            size={20} 
                            className={`text-gray-400 transition-transform ${expandido ? 'rotate-180' : ''}`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Detalles expandidos */}
                    <div className={`overflow-hidden transition-all duration-300 ${
                      expandido ? 'max-h-96' : 'max-h-0'
                    }`}>
                      <div className="px-6 pb-6 border-t border-gray-100">
                        {/* Info de recolección */}
                        {(pedido.estado === 'listo' || pedido.estado === 'en_preparacion') && (
                          <div className="bg-pier-arena/50 rounded-xl p-4 mt-4 mb-4">
                            <div className="flex items-center gap-2 text-pier-verde-oscuro">
                              <MapPin size={18} />
                              <span className="font-semibold">Recoger en:</span>
                              <span>Pier Repostería - Sucursal Principal</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-600 mt-2">
                              <Clock size={18} />
                              <span>Hora programada: {pedido.horaRecoleccion} hrs</span>
                            </div>
                          </div>
                        )}

                        {/* Items */}
                        <h4 className="font-bold text-pier-verde-oscuro mt-4 mb-3">Productos:</h4>
                        <div className="space-y-2">
                          {pedido.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between text-sm py-2 border-b border-gray-100 last:border-0">
                              <span className="text-gray-600">
                                {item.nombre} × {item.cantidad}
                              </span>
                              <span className="font-semibold">
                                ${(item.precio * item.cantidad).toLocaleString('es-MX')}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Total */}
                        <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-200">
                          <span className="font-bold text-pier-verde-oscuro">Total del pedido</span>
                          <span className="text-2xl font-bold text-pier-verde">
                            ${pedido.total.toLocaleString('es-MX')}
                          </span>
                        </div>

                        {/* Acciones según estado */}
                        {(pedido.estado === 'completado' || pedido.estado === 'listo') && (
                          <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-gray-100">
                            <Link
                              to="/cliente/reembolsos"
                              className="inline-flex items-center gap-2 px-5 py-2.5 border border-gray-200 text-gray-600 rounded-xl font-semibold hover:bg-gray-50 transition-all text-sm"
                            >
                              <RotateCcw size={16} />
                              Solicitar Reembolso
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default MisPedidos;