import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { ChevronRight, Package } from 'lucide-react';
import FeedInicio from '../feed/FeedInicio';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface PedidoActivo {
  id: number;
  numero: string;
  estado: string;
  total: string;
  created_at: string;
  items: { nombre: string; cantidad: number }[] | null;
}

const ESTADOS_EN_CURSO = ['pendiente', 'en_preparacion', 'listo', 'asignado', 'en_camino'];

const getToken = () => localStorage.getItem('pierreposteria_token');
const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

const getEstadoLabel = (estado: string) => {
  switch (estado) {
    case 'pendiente': return { label: 'Pendiente', color: 'text-yellow-600 bg-yellow-100' };
    case 'en_preparacion': return { label: 'Preparando', color: 'text-blue-600 bg-blue-100' };
    case 'listo': return { label: 'Listo', color: 'text-green-600 bg-green-100' };
    case 'asignado': return { label: 'Repartidor asignado', color: 'text-indigo-600 bg-indigo-100' };
    case 'en_camino': return { label: 'En camino', color: 'text-amber-600 bg-amber-100' };
    case 'entregado': return { label: 'Entregado', color: 'text-emerald-600 bg-emerald-100' };
    default: return { label: estado, color: 'text-gray-600 bg-gray-100' };
  }
};

// Inicio del cliente con sesión: el saludo, la tarjeta del pedido en curso
// (dato en vivo) y debajo el feed de Pier con las promociones intercaladas
export default function DashboardCliente() {
  const { user } = useAuth();
  const [pedidoEnCurso, setPedidoEnCurso] = useState<PedidoActivo | null>(null);

  const cargarPedido = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/pedidos/mis-pedidos`, { headers: authHeaders() });
      const data: { success?: boolean; pedidos?: PedidoActivo[] } = await res.json();
      if (data.success && data.pedidos) {
        setPedidoEnCurso(data.pedidos.find((p) => ESTADOS_EN_CURSO.includes(p.estado)) ?? null);
      }
    } catch { /* silencio: reintenta en el siguiente ciclo */ }
  }, []);

  useEffect(() => { cargarPedido(); }, [cargarPedido]);

  // Datos al momento: solo la parte viva del inicio (estado del pedido en curso)
  useAutoRefresh(cargarPedido, 20000);

  const estadoPedido = pedidoEnCurso ? getEstadoLabel(pedidoEnCurso.estado) : null;
  const totalItems = pedidoEnCurso?.items?.length ?? 0;

  return (
    <div className="min-h-screen bg-pier-arena pt-24 pb-16">
      <div className="max-w-2xl mx-auto px-4 sm:px-6">

        {/* Saludo + Pedido en curso */}
        <section className="anim-aparicion bg-gradient-to-r from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro rounded-3xl p-6 md:p-8 shadow-xl">
          <p className="text-white/80 text-sm font-medium mb-1">Bienvenido de vuelta</p>
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-white mb-2">Hola, {user?.nombre?.split(' ')[0] || 'Cliente'}</h1>
          <p className="text-white/90 md:text-lg">¿Qué antojo dulce tienes hoy? Descubre nuestras deliciosas creaciones.</p>

          {pedidoEnCurso && estadoPedido && (
            <Link to="/cliente/pedidos" className="presionable mt-6 block bg-white rounded-2xl p-4 sm:p-5 shadow-lg hover:shadow-2xl transition-shadow">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 bg-pier-verde/10 rounded-xl flex items-center justify-center shrink-0"><Package className="text-pier-verde-oscuro" size={22} aria-hidden="true" /></div>
                  <div className="min-w-0"><p className="text-xs text-gray-500 font-medium">Pedido en curso</p><p className="font-bold text-gray-800 text-lg truncate">#{pedidoEnCurso.numero}</p></div>
                </div>
                <span className={`px-3 py-1.5 rounded-full text-xs font-bold ${estadoPedido.color}`}>{estadoPedido.label}</span>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-sm text-gray-600">{pedidoEnCurso.items?.[0]?.nombre || 'Pedido'} {totalItems > 1 ? `y ${totalItems - 1} más` : ''}</p>
                <p className="text-pier-verde-oscuro font-bold text-lg mt-1">${parseFloat(pedidoEnCurso.total).toLocaleString('es-MX')}</p>
              </div>
              <div className="flex items-center justify-end mt-3 text-pier-verde-oscuro text-sm font-medium">
                <span>Ver detalle</span><ChevronRight size={16} aria-hidden="true" />
              </div>
            </Link>
          )}
        </section>

        <FeedInicio />
      </div>
    </div>
  );
}
