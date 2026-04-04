import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Star, ChevronDown, ChevronUp, ThumbsUp, Check, Filter, Award, Clock, RefreshCw } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

type EstadoResena = 'pendiente' | 'aprobada' | 'rechazada';

interface Resena {
  id: number;
  producto_id: number;
  producto_nombre: string;
  producto_imagen: string | null;
  rating: number;
  titulo: string | null;
  comentario: string;
  fotos: { url: string }[] | null;
  estado: EstadoResena;
  motivo_rechazo: string | null;
  respuesta_negocio: string | null;
  verificada: boolean;
  util_count: number;
  created_at: string;
}

const Resenas = () => {
  const [resenas, setResenas] = useState<Resena[]>([]);
  const [cargando, setCargando] = useState(true);
  const [resenaExpandida, setResenaExpandida] = useState<number | null>(null);
  const [filtroEstrellas, setFiltroEstrellas] = useState<number>(0);
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());

  const getToken = () => localStorage.getItem('pierreposteria_token');
  const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await fetch(`${API_URL}/api/resenas/mis-resenas`, { headers: authHeaders() });
        const data = await res.json();
        if (data.success) setResenas(data.resenas);
      } catch { /* silencio */ }
      finally { setCargando(false); }
    };
    cargar();
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { const s = entry.target.getAttribute('data-section'); if (s) setVisibleSections(prev => new Set([...prev, s])); } });
    }, { threshold: 0.1 });
    document.querySelectorAll('[data-section]').forEach(s => observer.observe(s));
    return () => observer.disconnect();
  }, [resenas]);

  const getEstadoBadge = (estado: EstadoResena) => {
    switch (estado) {
      case 'aprobada': return { label: 'Publicada', color: 'bg-green-100 text-green-700', icon: <Check size={12} /> };
      case 'pendiente': return { label: 'En revisión', color: 'bg-yellow-100 text-yellow-700', icon: <Clock size={12} /> };
      case 'rechazada': return { label: 'Rechazada', color: 'bg-red-100 text-red-700', icon: <Clock size={12} /> };
    }
  };

  const resenasFiltradas = filtroEstrellas === 0 ? resenas : resenas.filter(r => r.rating === filtroEstrellas);

  const promedioRating = resenas.length > 0 ? (resenas.reduce((a, r) => a + r.rating, 0) / resenas.length).toFixed(1) : '0.0';

  if (cargando) {
    return (<div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-32 flex items-center justify-center"><RefreshCw size={32} className="animate-spin text-pier-verde" /></div>);
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      <section className="bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-12 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm"><Star size={32} className="text-white" /></div>
            <div><h1 className="text-4xl font-heading font-bold">Mis Reseñas</h1><p className="text-pier-arena">{resenas.length} reseñas escritas · Promedio: {promedioRating} ★</p></div>
          </div>
        </div>
      </section>

      <section className="py-6 -mt-6 relative z-10">
        <div className="max-w-4xl mx-auto px-4">
          {/* Filtro por estrellas */}
          <div className="bg-white rounded-2xl shadow-xl p-4 mb-6">
            <div className="flex flex-wrap gap-2 justify-center items-center">
              <Filter size={16} className="text-gray-400" />
              <button onClick={() => setFiltroEstrellas(0)} className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${filtroEstrellas === 0 ? 'bg-pier-verde text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Todas</button>
              {[5, 4, 3, 2, 1].map(n => (
                <button key={n} onClick={() => setFiltroEstrellas(n)} className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all flex items-center gap-1 ${filtroEstrellas === n ? 'bg-pier-verde text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                  {n} <Star size={12} className={filtroEstrellas === n ? 'fill-white' : 'fill-yellow-400 text-yellow-400'} />
                </button>
              ))}
            </div>
          </div>

          {resenasFiltradas.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl shadow-xl">
              <Star size={48} className="mx-auto text-gray-300 mb-4" />
              <h2 className="text-2xl font-bold text-pier-verde-oscuro mb-2">{filtroEstrellas > 0 ? `No tienes reseñas de ${filtroEstrellas} estrellas` : 'No has escrito reseñas'}</h2>
              <p className="text-gray-500 mb-6">Compra productos y comparte tu opinión.</p>
              <Link to="/cliente/productos" className="inline-flex items-center gap-2 bg-pier-verde text-white px-6 py-3 rounded-full font-semibold hover:bg-pier-verde-oscuro transition-all">Ver Productos</Link>
            </div>
          ) : (
            <div data-section="resenas" className="space-y-4">
              {resenasFiltradas.map((resena, index) => {
                const estadoBadge = getEstadoBadge(resena.estado);
                const expandida = resenaExpandida === resena.id;

                return (
                  <div key={resena.id}
                    className={`bg-white rounded-2xl shadow-lg overflow-hidden transition-all duration-300 ${visibleSections.has('resenas') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}
                    style={{ transitionDelay: `${index * 80}ms` }}>
                    <div className="p-6 cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => setResenaExpandida(expandida ? null : resena.id)}>
                      <div className="flex gap-4">
                        <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0">
                          <img src={resena.producto_imagen || 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=100'} alt={resena.producto_nombre}
                            className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=100'; }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <Link to={`/cliente/producto/${resena.producto_id}`} className="font-bold text-pier-verde-oscuro hover:text-pier-verde transition-colors">{resena.producto_nombre}</Link>
                              <div className="flex items-center gap-2 mt-1">
                                <div className="flex gap-0.5">{[...Array(5)].map((_, i) => <Star key={i} size={14} className={i < resena.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} />)}</div>
                                <span className={`px-2 py-0.5 rounded-full text-xs font-medium flex items-center gap-1 ${estadoBadge.color}`}>{estadoBadge.icon} {estadoBadge.label}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-gray-400">{new Date(resena.created_at).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                              {expandida ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
                            </div>
                          </div>
                          {resena.titulo && <p className="font-semibold text-gray-800 text-sm mt-2">{resena.titulo}</p>}
                          <p className="text-gray-600 text-sm mt-1 line-clamp-2">{resena.comentario}</p>
                        </div>
                      </div>
                    </div>

                    <div className={`overflow-hidden transition-all duration-300 ${expandida ? 'max-h-96' : 'max-h-0'}`}>
                      <div className="px-6 pb-6 border-t border-gray-100 pt-4">
                        <p className="text-gray-600 text-sm">{resena.comentario}</p>
                        {resena.verificada && <div className="flex items-center gap-1 text-pier-verde text-xs mt-3"><Award size={14} /> Compra verificada</div>}
                        <div className="flex items-center gap-1 text-gray-400 text-xs mt-2"><ThumbsUp size={12} /> {resena.util_count} personas encontraron esto útil</div>
                        {resena.respuesta_negocio && (
                          <div className="mt-4 bg-pier-arena/30 rounded-xl p-4">
                            <p className="text-xs font-bold text-pier-verde-oscuro mb-1">Respuesta de Pier Repostería:</p>
                            <p className="text-sm text-gray-700">{resena.respuesta_negocio}</p>
                          </div>
                        )}
                        {resena.estado === 'rechazada' && resena.motivo_rechazo && (
                          <div className="mt-4 bg-red-50 rounded-xl p-4">
                            <p className="text-xs font-bold text-red-700 mb-1">Motivo de rechazo:</p>
                            <p className="text-sm text-red-600">{resena.motivo_rechazo}</p>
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

export default Resenas;