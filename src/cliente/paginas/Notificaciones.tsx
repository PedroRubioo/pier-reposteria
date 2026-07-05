import { useState, useEffect } from 'react';
import { Bell,  Package, CreditCard, Star, Clock, CheckCheck, RefreshCw, MessageSquare } from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

type TipoNotificacion = 'pedido' | 'pago' | 'promocion' | 'sistema' | 'aviso' | 'recordatorio' | 'personalizada';

interface Notificacion {
  id: number;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string;
  leida: boolean;
  created_at: string;
}

const Notificaciones = () => {
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);
  const [noLeidas, setNoLeidas] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState<'todas' | 'no-leidas'>('todas');
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());

  const getToken = () => localStorage.getItem('pierreposteria_token');
  const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

  const cargarNotificaciones = async () => {
    try {
      const res = await fetch(`${API_URL}/api/notificaciones`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success) {
        setNotificaciones(data.notificaciones);
        setNoLeidas(data.no_leidas);
      }
    } catch { /* silencio */ }
    finally { setCargando(false); }
  };

  useEffect(() => { cargarNotificaciones(); }, []);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(cargarNotificaciones, 20000);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { const s = entry.target.getAttribute('data-section'); if (s) setVisibleSections(prev => new Set([...prev, s])); } });
    }, { threshold: 0.1 });
    document.querySelectorAll('[data-section]').forEach(s => observer.observe(s));
    return () => observer.disconnect();
  }, [notificaciones]);

  const getIconoTipo = (tipo: TipoNotificacion) => {
    switch (tipo) {
      case 'pedido': return <Package size={20} />;
      case 'pago': return <CreditCard size={20} />;
      case 'promocion': return <Star size={20} />;
      case 'aviso': case 'recordatorio': return <Clock size={20} />;
      case 'personalizada': return <MessageSquare size={20} />;
      default: return <Bell size={20} />;
    }
  };

  const getColorTipo = (tipo: TipoNotificacion) => {
    switch (tipo) {
      case 'pedido': return 'bg-blue-500';
      case 'pago': return 'bg-green-500';
      case 'promocion': return 'bg-pier-dorado';
      case 'aviso': case 'recordatorio': return 'bg-orange-500';
      case 'personalizada': return 'bg-purple-500';
      default: return 'bg-gray-500';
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

  const marcarComoLeida = async (id: number) => {
    try {
      await fetch(`${API_URL}/api/notificaciones/${id}/leer`, { method: 'PUT', headers: authHeaders() });
      setNotificaciones(prev => prev.map(n => n.id === id ? { ...n, leida: true } : n));
      setNoLeidas(prev => Math.max(prev - 1, 0));
    } catch { /* silencio */ }
  };

  const marcarTodasComoLeidas = async () => {
    try {
      await fetch(`${API_URL}/api/notificaciones/leer-todas`, { method: 'PUT', headers: authHeaders() });
      setNotificaciones(prev => prev.map(n => ({ ...n, leida: true })));
      setNoLeidas(0);
    } catch { /* silencio */ }
  };

  const notificacionesFiltradas = filtro === 'no-leidas' ? notificaciones.filter(n => !n.leida) : notificaciones;

  if (cargando) {
    return (<div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-32 flex items-center justify-center"><RefreshCw size={32} className="animate-spin text-pier-verde" /></div>);
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      <section className="bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-12 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm"><Bell size={32} className="text-white" /></div>
              <div><h1 className="text-4xl font-heading font-bold">Notificaciones</h1><p className="text-pier-arena">{noLeidas > 0 ? `${noLeidas} sin leer` : 'Todo al día'}</p></div>
            </div>
            {noLeidas > 0 && (
              <button onClick={marcarTodasComoLeidas} className="flex items-center gap-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-medium transition-colors"><CheckCheck size={18} /> Marcar todas como leídas</button>
            )}
          </div>
        </div>
      </section>

      <section className="py-6 -mt-6 relative z-10">
        <div className="max-w-3xl mx-auto px-4">
          <div className="bg-white rounded-2xl shadow-xl p-4 mb-6">
            <div className="flex gap-2 justify-center">
              <button onClick={() => setFiltro('todas')} className={`px-5 py-2 rounded-full font-semibold transition-all ${filtro === 'todas' ? 'bg-pier-verde text-white shadow-lg' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Todas ({notificaciones.length})</button>
              <button onClick={() => setFiltro('no-leidas')} className={`px-5 py-2 rounded-full font-semibold transition-all ${filtro === 'no-leidas' ? 'bg-pier-verde text-white shadow-lg' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Sin leer ({noLeidas})</button>
            </div>
          </div>

          {notificacionesFiltradas.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl shadow-xl">
              <Bell size={48} className="mx-auto text-gray-300 mb-4" />
              <h2 className="text-2xl font-bold text-pier-verde-oscuro mb-2">{filtro === 'no-leidas' ? 'No tienes notificaciones sin leer' : 'No tienes notificaciones'}</h2>
              <p className="text-gray-500">Las notificaciones de tus pedidos y promociones aparecerán aquí.</p>
            </div>
          ) : (
            <div data-section="notificaciones" className="space-y-3">
              {notificacionesFiltradas.map((notif, index) => (
                <div key={notif.id}
                  onClick={() => !notif.leida && marcarComoLeida(notif.id)}
                  className={`bg-white rounded-xl shadow-md p-5 flex gap-4 transition-all duration-300 cursor-pointer hover:shadow-lg ${!notif.leida ? 'border-l-4 border-pier-verde bg-pier-verde/5' : ''} ${visibleSections.has('notificaciones') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}
                  style={{ transitionDelay: `${index * 50}ms` }}>
                  <div className={`w-10 h-10 ${getColorTipo(notif.tipo)} rounded-xl flex items-center justify-center text-white flex-shrink-0`}>{getIconoTipo(notif.tipo)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className={`font-bold text-sm ${!notif.leida ? 'text-pier-verde-oscuro' : 'text-gray-700'}`}>{notif.titulo}</h3>
                      <span className="text-xs text-gray-400 flex-shrink-0">{formatearFecha(notif.created_at)}</span>
                    </div>
                    <p className="text-gray-600 text-sm mt-1">{notif.mensaje}</p>
                    {!notif.leida && <span className="inline-block w-2 h-2 bg-pier-verde rounded-full mt-2"></span>}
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