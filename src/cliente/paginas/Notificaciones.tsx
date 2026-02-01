import React, { useState, useEffect } from 'react';
import { Bell, Check, Package, CreditCard, Star, Clock, Trash2, CheckCheck } from 'lucide-react';

interface Notificacion {
  id: number;
  tipo: 'pedido' | 'pago' | 'promocion' | 'sistema';
  titulo: string;
  mensaje: string;
  fecha: string;
  leida: boolean;
}

const Notificaciones: React.FC = () => {
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const [filtro, setFiltro] = useState<'todas' | 'no-leidas'>('todas');

  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([
    {
      id: 1,
      tipo: 'pedido',
      titulo: '¡Tu pedido está listo!',
      mensaje: 'El pedido #PIER-0042 está listo para recoger en nuestra sucursal principal.',
      fecha: '2025-01-30T14:30:00',
      leida: false
    },
    {
      id: 2,
      tipo: 'pago',
      titulo: 'Pago confirmado',
      mensaje: 'Tu pago de $830.00 MXN ha sido procesado exitosamente.',
      fecha: '2025-01-30T10:15:00',
      leida: false
    },
    {
      id: 3,
      tipo: 'promocion',
      titulo: '🎂 ¡Promoción especial!',
      mensaje: '20% de descuento en todos los pasteles de tres leches este fin de semana.',
      fecha: '2025-01-29T09:00:00',
      leida: true
    },
    {
      id: 4,
      tipo: 'pedido',
      titulo: 'Pedido en preparación',
      mensaje: 'Tu pedido #PIER-0042 ha comenzado a prepararse.',
      fecha: '2025-01-29T16:45:00',
      leida: true
    },
    {
      id: 5,
      tipo: 'sistema',
      titulo: 'Bienvenido a Pier Repostería',
      mensaje: 'Gracias por registrarte. Explora nuestros deliciosos productos.',
      fecha: '2025-01-20T12:00:00',
      leida: true
    },
  ]);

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

  const getIconoTipo = (tipo: Notificacion['tipo']) => {
    switch (tipo) {
      case 'pedido':
        return <Package size={20} />;
      case 'pago':
        return <CreditCard size={20} />;
      case 'promocion':
        return <Star size={20} />;
      case 'sistema':
        return <Bell size={20} />;
    }
  };

  const getColorTipo = (tipo: Notificacion['tipo']) => {
    switch (tipo) {
      case 'pedido':
        return 'bg-blue-500';
      case 'pago':
        return 'bg-green-500';
      case 'promocion':
        return 'bg-pier-dorado';
      case 'sistema':
        return 'bg-gray-500';
    }
  };

  const formatearFecha = (fechaStr: string) => {
    const fecha = new Date(fechaStr);
    const ahora = new Date();
    const diff = ahora.getTime() - fecha.getTime();
    const horas = Math.floor(diff / (1000 * 60 * 60));
    const dias = Math.floor(horas / 24);

    if (horas < 1) return 'Hace unos minutos';
    if (horas < 24) return `Hace ${horas} hora${horas > 1 ? 's' : ''}`;
    if (dias < 7) return `Hace ${dias} día${dias > 1 ? 's' : ''}`;
    return fecha.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
  };

  const marcarComoLeida = (id: number) => {
    setNotificaciones(notificaciones.map(n => 
      n.id === id ? { ...n, leida: true } : n
    ));
  };

  const marcarTodasComoLeidas = () => {
    setNotificaciones(notificaciones.map(n => ({ ...n, leida: true })));
  };

  const eliminarNotificacion = (id: number) => {
    setNotificaciones(notificaciones.filter(n => n.id !== id));
  };

  const notificacionesFiltradas = filtro === 'no-leidas' 
    ? notificaciones.filter(n => !n.leida)
    : notificaciones;

  const noLeidas = notificaciones.filter(n => !n.leida).length;

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      {/* Hero */}
      <section className="bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-12 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                <Bell size={32} className="text-white" />
                {noLeidas > 0 && (
                  <span className="absolute -top-2 -right-2 w-6 h-6 bg-pier-dorado rounded-full flex items-center justify-center text-sm font-bold">
                    {noLeidas}
                  </span>
                )}
              </div>
              <div>
                <h1 className="text-4xl font-heading font-bold">Notificaciones</h1>
                <p className="text-pier-arena">
                  {noLeidas > 0 ? `${noLeidas} sin leer` : 'Todas leídas'}
                </p>
              </div>
            </div>

            {noLeidas > 0 && (
              <button
                onClick={marcarTodasComoLeidas}
                className="flex items-center gap-2 bg-white/20 hover:bg-white/30 px-4 py-2 rounded-full font-semibold transition-colors"
              >
                <CheckCheck size={18} />
                Marcar todas como leídas
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Filtros */}
      <section className="py-6 -mt-6 relative z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl shadow-xl p-4 flex justify-center gap-4">
            <button
              onClick={() => setFiltro('todas')}
              className={`px-6 py-2 rounded-full font-semibold transition-all ${
                filtro === 'todas'
                  ? 'bg-pier-verde text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Todas ({notificaciones.length})
            </button>
            <button
              onClick={() => setFiltro('no-leidas')}
              className={`px-6 py-2 rounded-full font-semibold transition-all ${
                filtro === 'no-leidas'
                  ? 'bg-pier-verde text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Sin leer ({noLeidas})
            </button>
          </div>
        </div>
      </section>

      {/* Lista de notificaciones */}
      <section className="py-8 pb-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {notificacionesFiltradas.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl shadow-xl">
              <div className="w-24 h-24 bg-pier-verde/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <Bell size={48} className="text-pier-verde" />
              </div>
              <h2 className="text-2xl font-bold text-pier-verde-oscuro mb-4">
                {filtro === 'no-leidas' ? 'No tienes notificaciones sin leer' : 'No tienes notificaciones'}
              </h2>
              <p className="text-gray-600">
                Te notificaremos cuando haya novedades sobre tus pedidos.
              </p>
            </div>
          ) : (
            <div 
              data-section="notificaciones"
              className="space-y-4"
            >
              {notificacionesFiltradas.map((notificacion, index) => (
                <div
                  key={notificacion.id}
                  onClick={() => !notificacion.leida && marcarComoLeida(notificacion.id)}
                  className={`bg-white rounded-2xl shadow-lg p-6 transition-all duration-500 cursor-pointer hover:shadow-xl ${
                    !notificacion.leida ? 'border-l-4 border-pier-verde bg-pier-verde/5' : ''
                  } ${
                    visibleSections.has('notificaciones')
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 translate-y-10'
                  }`}
                  style={{ transitionDelay: `${index * 50}ms` }}
                >
                  <div className="flex gap-4">
                    {/* Icono */}
                    <div className={`w-12 h-12 ${getColorTipo(notificacion.tipo)} rounded-xl flex items-center justify-center text-white flex-shrink-0`}>
                      {getIconoTipo(notificacion.tipo)}
                    </div>

                    {/* Contenido */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className={`font-bold text-pier-verde-oscuro ${!notificacion.leida ? 'text-lg' : ''}`}>
                            {notificacion.titulo}
                          </h3>
                          <p className="text-gray-600 mt-1">
                            {notificacion.mensaje}
                          </p>
                        </div>
                        
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            eliminarNotificacion(notificacion.id);
                          }}
                          className="text-gray-400 hover:text-red-500 transition-colors p-2"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>

                      <div className="flex items-center gap-4 mt-3">
                        <span className="text-sm text-gray-400 flex items-center gap-1">
                          <Clock size={14} />
                          {formatearFecha(notificacion.fecha)}
                        </span>
                        {!notificacion.leida && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-pier-verde bg-pier-verde/10 px-2 py-1 rounded-full">
                            <span className="w-2 h-2 bg-pier-verde rounded-full"></span>
                            Nueva
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Notificaciones;