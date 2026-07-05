import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, ShoppingBag, Star, RefreshCw, Check, AlertCircle } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface ProductoFavorito {
  id: number;
  nombre: string;
  categoria: string;
  imagen_url: string | null;
  precio_chico: string;
  rating: string;
  reviews: string;
}

const Favoritos = () => {
  const [favoritos, setFavoritos] = useState<ProductoFavorito[]>([]);
  const [cargando, setCargando] = useState(true);
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);

  const getToken = () => localStorage.getItem('pierreposteria_token');
  const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

  const mostrarToast = (msg: string, tipo: 'exito' | 'error') => {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 3000);
  };

  const cargarFavoritos = async () => {
    try {
      const res = await fetch(`${API_URL}/api/favoritos`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success) setFavoritos(data.favoritos);
    } catch { mostrarToast('Error al cargar favoritos', 'error'); }
    finally { setCargando(false); }
  };

  useEffect(() => { cargarFavoritos(); }, []);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { const s = entry.target.getAttribute('data-section'); if (s) setVisibleSections(prev => new Set([...prev, s])); } });
    }, { threshold: 0.1 });
    document.querySelectorAll('[data-section]').forEach(s => observer.observe(s));
    return () => observer.disconnect();
  }, [favoritos]);

  const eliminarFavorito = async (productoId: number) => {
    try {
      const res = await fetch(`${API_URL}/api/favoritos/${productoId}`, { method: 'DELETE', headers: authHeaders() });
      const data = await res.json();
      if (data.success) {
        setFavoritos(prev => prev.filter(f => f.id !== productoId));
        mostrarToast('Eliminado de favoritos', 'exito');
      }
    } catch { mostrarToast('Error al eliminar', 'error'); }
  };

  const agregarAlCarrito = async (productoId: number) => {
    try {
      const res = await fetch(`${API_URL}/api/carrito`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ producto_id: productoId, cantidad: 1, tamano: 'chico' })
      });
      const data = await res.json();
      if (data.success) mostrarToast(data.message, 'exito');
      else mostrarToast(data.message, 'error');
    } catch { mostrarToast('Error al agregar al carrito', 'error'); }
  };

  if (cargando) {
    return (<div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-32 flex items-center justify-center"><RefreshCw size={32} className="animate-spin text-pier-verde" /></div>);
  }

  if (favoritos.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-32">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="bg-white rounded-3xl shadow-xl p-12">
            <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6"><Heart size={48} className="text-red-400" /></div>
            <h1 className="text-3xl font-heading font-bold text-pier-verde-oscuro mb-4">No tienes favoritos aÃºn</h1>
            <p className="text-gray-600 mb-8">Explora nuestros productos y guarda tus favoritos para encontrarlos fÃ¡cilmente.</p>
            <Link to="/cliente/productos" className="inline-flex items-center gap-2 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white px-8 py-4 rounded-full font-bold hover:shadow-xl hover:scale-105 transition-all"><ShoppingBag size={20} /> Ver Productos</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      <section className="bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-12 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm"><Heart size={32} className="text-white" /></div>
            <div><h1 className="text-4xl font-heading font-bold">Mis Favoritos</h1><p className="text-pier-arena">{favoritos.length} productos guardados</p></div>
          </div>
        </div>
      </section>

      <section className="py-12 -mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div data-section="favoritos" className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {favoritos.map((producto, index) => (
              <div key={producto.id}
                className={`group bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-500 hover:-translate-y-2 ${visibleSections.has('favoritos') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}
                style={{ transitionDelay: `${index * 100}ms` }}>
                <div className="relative aspect-square overflow-hidden">
                  <img src={producto.imagen_url || 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400'} alt={producto.nombre}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400'; }} />
                  <button onClick={() => eliminarFavorito(producto.id)}
                    className="absolute top-3 right-3 w-10 h-10 bg-white/90 rounded-full flex items-center justify-center shadow-lg hover:bg-red-50 hover:scale-110 transition-all">
                    <Heart size={20} className="fill-red-500 text-red-500" />
                  </button>
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Link to={`/cliente/producto/${producto.id}`} className="bg-white text-pier-verde-oscuro px-6 py-3 rounded-full font-bold hover:bg-pier-verde hover:text-white transition-colors transform scale-90 group-hover:scale-100">Ver Producto</Link>
                  </div>
                </div>
                <div className="p-4">
                  <span className="inline-block px-3 py-1 bg-pier-verde/10 text-pier-verde text-xs font-semibold rounded-full mb-2">{producto.categoria}</span>
                  <h3 className="font-bold text-pier-verde-oscuro mb-2 line-clamp-2 group-hover:text-pier-verde transition-colors">{producto.nombre}</h3>
                  <div className="flex items-center gap-1 mb-3">
                    {[...Array(Math.min(Math.round(parseFloat(producto.rating) || 0), 5))].map((_, i) => <Star key={i} size={14} className="fill-yellow-400 text-yellow-400" />)}
                    <span className="text-xs text-gray-400 ml-1">({producto.reviews})</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-xl font-bold text-pier-verde">Desde ${parseFloat(producto.precio_chico).toLocaleString('es-MX')}</p>
                    <button onClick={() => agregarAlCarrito(producto.id)} className="w-10 h-10 bg-pier-verde/10 rounded-full flex items-center justify-center text-pier-verde hover:bg-pier-verde hover:text-white transition-colors"><ShoppingCart size={18} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertCircle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.msg}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Favoritos;