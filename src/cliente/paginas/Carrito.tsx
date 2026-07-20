import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Trash2, Plus, Minus, ArrowRight, ShoppingBag, ChevronLeft, RefreshCw, Check, X, AlertCircle } from 'lucide-react';
import RecomendacionesApriori from '../componentes/RecomendacionesApriori';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface ItemCarrito {
  carrito_item_id: number;
  producto_id: number;
  nombre: string;
  descripcion: string | null;
  imagen_url: string | null;
  precio_unitario: string;
  precio_original?: number;
  subtotal: string;
  tamano: string;
  cantidad: number;
  categoria: string;
  stock_online: number;
  tiene_descuento?: boolean;
  promo_tipo?: string;
  promo_nombre?: string;
}

interface CarritoData {
  items: ItemCarrito[];
  total: number;
  total_items: number;
}

const Carrito = () => {
  const navigate = useNavigate();
  const [carrito, setCarrito] = useState<CarritoData | null>(null);
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState<number | null>(null);
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());

  const getToken = () => localStorage.getItem('pierreposteria_token');
  const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

  const mostrarToast = (msg: string, tipo: 'exito' | 'error') => {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 3000);
  };

  const cargarCarrito = async () => {
    try {
      const res = await fetch(`${API_URL}/api/carrito`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success) setCarrito(data.carrito);
    } catch {
      mostrarToast('Error al cargar carrito', 'error');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargarCarrito(); }, []);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { const s = entry.target.getAttribute('data-section'); if (s) setVisibleSections(prev => new Set([...prev, s])); } });
    }, { threshold: 0.1 });
    document.querySelectorAll('[data-section]').forEach(s => observer.observe(s));
    return () => observer.disconnect();
  }, [carrito]);

  const actualizarCantidad = async (itemId: number, nuevaCantidad: number) => {
    if (nuevaCantidad < 1) return;
    setActualizando(itemId);
    try {
      const res = await fetch(`${API_URL}/api/carrito/${itemId}`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({ cantidad: nuevaCantidad })
      });
      const data = await res.json();
      if (data.success) await cargarCarrito();
      else mostrarToast(data.message, 'error');
    } catch { mostrarToast('Error al actualizar', 'error'); }
    finally { setActualizando(null); }
  };

  const eliminarItem = async (itemId: number) => {
    try {
      const res = await fetch(`${API_URL}/api/carrito/${itemId}`, { method: 'DELETE', headers: authHeaders() });
      const data = await res.json();
      if (data.success) { await cargarCarrito(); mostrarToast('Producto eliminado del carrito', 'exito'); }
    } catch { mostrarToast('Error al eliminar', 'error'); }
  };

  if (cargando) {
    return (<div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-32 flex items-center justify-center"><RefreshCw size={32} className="animate-spin text-pier-verde" /></div>);
  }

  if (!carrito || carrito.items.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-32">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="bg-white rounded-3xl shadow-xl p-12">
            <div className="w-24 h-24 bg-pier-verde/10 rounded-full flex items-center justify-center mx-auto mb-6"><ShoppingCart size={48} className="text-pier-verde" /></div>
            <h1 className="text-3xl font-heading font-bold text-pier-verde-oscuro mb-4">Tu carrito está vacío</h1>
            <p className="text-gray-600 mb-8">Parece que aún no has agregado productos a tu carrito. ¡Explora nuestro catálogo!</p>
            <Link to="/cliente/productos" className="inline-flex items-center gap-2 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white px-8 py-4 rounded-full font-bold hover:shadow-xl hover:scale-105 transition-all"><ShoppingBag size={20} /> Ver Productos</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-pier-verde hover:text-pier-verde-oscuro transition-colors font-medium"><ChevronLeft size={20} /> Seguir comprando</button>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <h1 className="text-4xl font-heading font-bold text-pier-verde-oscuro mb-8">
          Mi Carrito <span className="text-lg font-normal text-gray-500 ml-3">({carrito.total_items} productos)</span>
        </h1>

        <div className="grid lg:grid-cols-3 gap-8">
          <div data-section="items" className={`lg:col-span-2 space-y-4 transition-all duration-700 ${visibleSections.has('items') ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10'}`}>
            {carrito.items.map((item, index) => (
              <div key={item.carrito_item_id} className="bg-white rounded-2xl shadow-lg p-6 flex gap-6 hover:shadow-xl transition-all" style={{ transitionDelay: `${index * 100}ms` }}>
                <div className="w-32 h-32 rounded-xl overflow-hidden flex-shrink-0">
                  <img src={item.imagen_url || 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=200'} alt={item.nombre} className="w-full h-full object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=200'; }} />
                </div>
                <div className="flex-1 flex flex-col">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-lg text-pier-verde-oscuro">{item.nombre}</h3>
                      <span className="inline-block px-3 py-1 bg-pier-verde/10 text-pier-verde text-sm rounded-full mt-2">{item.tamano}</span>
                    </div>
                    <button onClick={() => eliminarItem(item.carrito_item_id)} className="text-gray-400 hover:text-red-500 transition-colors p-2"><Trash2 size={20} /></button>
                  </div>
                  <div className="mt-auto flex items-center justify-between">
                    <div className="flex items-center gap-3 bg-gray-100 rounded-full p-1">
                      <button onClick={() => actualizarCantidad(item.carrito_item_id, item.cantidad - 1)} disabled={actualizando === item.carrito_item_id}
                        className="w-8 h-8 rounded-full bg-white shadow flex items-center justify-center hover:bg-gray-50 transition-colors disabled:opacity-50"><Minus size={16} /></button>
                      <span className="font-bold w-8 text-center">{actualizando === item.carrito_item_id ? <RefreshCw size={14} className="animate-spin mx-auto" /> : item.cantidad}</span>
                      <button onClick={() => actualizarCantidad(item.carrito_item_id, item.cantidad + 1)} disabled={actualizando === item.carrito_item_id}
                        className="w-8 h-8 rounded-full bg-white shadow flex items-center justify-center hover:bg-gray-50 transition-colors disabled:opacity-50"><Plus size={16} /></button>
                    </div>
                    <div className="text-right">
                      {item.tiene_descuento && item.precio_original && (
                        <p className="text-xs text-gray-400 line-through">${(item.precio_original * item.cantidad).toLocaleString('es-MX')}</p>
                      )}
                      <p className={`text-xl font-bold ${item.tiene_descuento ? 'text-red-600' : 'text-pier-verde'}`}>${parseFloat(item.subtotal).toLocaleString('es-MX')}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Antes de pagar: acompañante sugerido por reglas de asociación */}
            <RecomendacionesApriori
              variante="carrito"
              itemsCarrito={carrito.items.map(item => ({ producto_id: item.producto_id, nombre: item.nombre, categoria: item.categoria }))}
              onAgregado={cargarCarrito}
            />
          </div>

          <div data-section="resumen" className={`lg:col-span-1 transition-all duration-700 ${visibleSections.has('resumen') ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-10'}`}>
            <div className="bg-white rounded-2xl shadow-xl p-6 sticky top-28">
              <h2 className="text-xl font-bold text-pier-verde-oscuro mb-6">Resumen del Pedido</h2>
              <div className="space-y-4 mb-6">
                {carrito.items.map(item => (
                  <div key={item.carrito_item_id} className="flex justify-between text-sm">
                    <span className="text-gray-600">{item.nombre} × {item.cantidad}</span>
                    <span className="font-semibold">${parseFloat(item.subtotal).toLocaleString('es-MX')}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-gray-200 pt-4 mb-6">
                <div className="flex justify-between items-center"><span className="text-gray-600">Subtotal</span><span className="font-bold text-xl">${carrito.total.toLocaleString('es-MX')}</span></div>
                <p className="text-sm text-gray-500 mt-2">* Recoger en sucursal (sin costo de envío)</p>
              </div>
              <div className="bg-pier-arena/50 rounded-xl p-4 mb-6">
                <div className="flex justify-between items-center"><span className="text-lg font-bold text-pier-verde-oscuro">Total</span><span className="text-2xl font-bold text-pier-verde">${carrito.total.toLocaleString('es-MX')}</span></div>
              </div>
              <button onClick={() => navigate('/cliente/checkout')} className="w-full bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-4 rounded-full font-bold text-lg flex items-center justify-center gap-2 hover:shadow-xl hover:scale-[1.02] transition-all">Proceder al Pago <ArrowRight size={20} /></button>
              <Link to="/cliente/productos" className="block text-center text-pier-verde hover:text-pier-verde-oscuro font-medium mt-4 transition-colors">Seguir comprando</Link>
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertCircle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.msg}</p>
            <button onClick={() => setToast(null)}><X size={14} className="text-gray-400" /></button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Carrito;