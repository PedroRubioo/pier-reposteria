import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { ArrowRight, CakeSlice, ChevronRight, Clock, Heart, Package, ShoppingCart } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import FeedInicio from '../feed/FeedInicio';
import { HORARIO_TEXTO, dentroDeHorario } from '../../utils/horarioNegocio';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface PedidoActivo {
  id: number;
  numero: string;
  estado: string;
  total: string;
  created_at: string;
  items: { nombre: string; cantidad: number }[] | null;
}

interface EstadoPedido {
  label: string;
  color: string;
}

const ESTADOS_EN_CURSO = ['pendiente', 'en_preparacion', 'listo', 'asignado', 'en_camino'];

const getToken = () => localStorage.getItem('pierreposteria_token');
const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

const getEstadoLabel = (estado: string): EstadoPedido => {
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

/** Tarjeta blanca de la columna lateral (misma piel que las tarjetas del feed) */
const TARJETA_LATERAL = 'rounded-2xl bg-white shadow-sm ring-1 ring-black/5';

const ACCESOS: { to: string; etiqueta: string; icono: LucideIcon }[] = [
  { to: '/cliente/productos', etiqueta: 'Catálogo', icono: CakeSlice },
  { to: '/cliente/pedidos', etiqueta: 'Mis pedidos', icono: Package },
  { to: '/cliente/favoritos', etiqueta: 'Favoritos', icono: Heart },
  { to: '/cliente/carrito', etiqueta: 'Carrito', icono: ShoppingCart },
];

/**
 * El pedido en curso. En teléfono va dentro del saludo; en escritorio vive
 * en la columna lateral fija, así sigue a la vista mientras se recorre el feed.
 */
function TarjetaPedido({ pedido, estado, lateral = false }: { pedido: PedidoActivo; estado: EstadoPedido; lateral?: boolean }) {
  const totalItems = pedido.items?.length ?? 0;
  return (
    <Link
      to="/cliente/pedidos"
      className={`presionable block p-4 transition-shadow sm:p-5 ${
        lateral ? `${TARJETA_LATERAL} hover:shadow-md` : 'rounded-2xl bg-white shadow-lg hover:shadow-2xl'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-12 h-12 bg-pier-verde/10 rounded-xl flex items-center justify-center shrink-0"><Package className="text-pier-verde-oscuro" size={22} aria-hidden="true" /></div>
          <div className="min-w-0"><p className="text-xs text-gray-500 font-medium">Pedido en curso</p><p className="font-bold text-gray-800 text-lg truncate">#{pedido.numero}</p></div>
        </div>
        <span className={`px-3 py-1.5 rounded-full text-xs font-bold ${estado.color}`}>{estado.label}</span>
      </div>
      <div className="bg-gray-50 rounded-xl p-3">
        <p className="text-sm text-gray-600">{pedido.items?.[0]?.nombre || 'Pedido'} {totalItems > 1 ? `y ${totalItems - 1} más` : ''}</p>
        <p className="text-pier-verde-oscuro font-bold text-lg mt-1">${parseFloat(pedido.total).toLocaleString('es-MX')}</p>
      </div>
      <div className="flex items-center justify-end mt-3 text-pier-verde-oscuro text-sm font-medium">
        <span>Ver detalle</span><ChevronRight size={16} aria-hidden="true" />
      </div>
    </Link>
  );
}

/** En la columna lateral, cuando no hay pedido en curso */
function InvitacionCatalogo() {
  return (
    <div className={`${TARJETA_LATERAL} p-5`}>
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pier-dorado/15">
          <CakeSlice size={22} className="text-pier-dorado-oscuro" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="font-heading font-bold text-gray-900">¿Se te antoja algo?</p>
          <p className="text-sm text-gray-600">Pide y recógelo en tienda o recíbelo en casa.</p>
        </div>
      </div>
      <Link
        to="/cliente/productos"
        className="presionable mt-4 flex items-center justify-center gap-2 rounded-full bg-pier-verde px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pier-verde-oscuro"
      >
        Ver el catálogo
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}

function HorarioTienda() {
  const abierto = dentroDeHorario();
  return (
    <div className={`${TARJETA_LATERAL} flex items-center gap-3 p-5`}>
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pier-verde/10">
        <Clock size={22} className="text-pier-verde-oscuro" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-500">Horario de la tienda</p>
        <p className="whitespace-nowrap font-semibold text-gray-900">{HORARIO_TEXTO}</p>
        <span className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${abierto ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
          {abierto ? 'Abierto ahora' : 'Cerrado'}
        </span>
      </div>
    </div>
  );
}

function AccesosRapidos() {
  return (
    <nav aria-label="Accesos rápidos" className={`${TARJETA_LATERAL} p-2`}>
      <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Accesos rápidos</p>
      <ul>
        {ACCESOS.map(({ to, etiqueta, icono: Icono }) => (
          <li key={to}>
            <Link
              to={to}
              className="presionable flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-pier-arena"
            >
              <Icono size={18} className="shrink-0 text-pier-verde-oscuro" aria-hidden="true" />
              {etiqueta}
              <ChevronRight size={16} className="ml-auto text-gray-400" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// Inicio del cliente con sesión: el saludo, la tarjeta del pedido en curso
// (dato en vivo) y el feed de Pier con las promociones intercaladas. En
// escritorio el feed conserva un ancho cómodo de lectura (las fotos van de
// 4:5 a 1.91:1, a todo el ancho serían gigantes) y a su lado va una columna
// fija con el pedido en curso, el horario y accesos rápidos, como las redes.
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

  return (
    <div className="min-h-screen bg-pier-arena pt-24 pb-16">
      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:grid lg:max-w-[1100px] lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8 lg:px-8">
        <div className="min-w-0">
          {/* Saludo (+ pedido en curso en teléfono) */}
          <section className="anim-aparicion bg-gradient-to-r from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro rounded-3xl p-6 md:p-8 shadow-xl">
            <p className="text-white/80 text-sm font-medium mb-1">Bienvenido de vuelta</p>
            <h1 className="text-3xl md:text-4xl font-heading font-bold text-white mb-2">Hola, {user?.nombre?.split(' ')[0] || 'Cliente'}</h1>
            <p className="text-white/90 md:text-lg">¿Qué antojo dulce tienes hoy? Descubre nuestras deliciosas creaciones.</p>

            {pedidoEnCurso && estadoPedido && (
              <div className="mt-6 lg:hidden">
                <TarjetaPedido pedido={pedidoEnCurso} estado={estadoPedido} />
              </div>
            )}
          </section>

          <FeedInicio />
        </div>

        {/* Columna lateral de escritorio: se queda a la vista al recorrer el feed */}
        <aside aria-label="Tu pedido y accesos rápidos" className="hidden space-y-4 lg:sticky lg:top-24 lg:block">
          {pedidoEnCurso && estadoPedido
            ? <TarjetaPedido pedido={pedidoEnCurso} estado={estadoPedido} lateral />
            : <InvitacionCatalogo />}
          <HorarioTienda />
          <AccesosRapidos />
        </aside>
      </div>
    </div>
  );
}
