import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Users, Search, Check, AlertTriangle, Shield,
  ChevronDown, ChevronUp, Mail, Phone, ToggleLeft, ToggleRight,
  Package, Tags, Megaphone, ClipboardList, CreditCard, RotateCcw, MessageSquareWarning,
  StarHalf, BarChart3, Bell, Loader2
} from 'lucide-react';
import AccesoVoz from '../../components/AccesoVoz';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

interface Usuario {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string | null;
  rol: string;
  activo: boolean;
  puesto: string | null;
  permisos: string[] | null;
  created_at: string;
  ultimo_acceso: string | null;
}

const MODULOS_DISPONIBLES = [
  { key: 'categorias', label: 'Categorías', icon: Tags },
  { key: 'productos', label: 'Productos', icon: Package },
  { key: 'promociones', label: 'Promociones', icon: Megaphone },
  { key: 'pedidos', label: 'Pedidos', icon: ClipboardList },
  { key: 'pagos', label: 'Pagos', icon: CreditCard },
  { key: 'reembolsos', label: 'Reembolsos', icon: RotateCcw },
  { key: 'quejas', label: 'Quejas', icon: MessageSquareWarning },
  { key: 'resenas', label: 'Reseñas', icon: StarHalf },
  { key: 'reportes', label: 'Reportes', icon: BarChart3 },
  { key: 'notificaciones', label: 'Notificaciones', icon: Bell },
];

const GestionUsuarios: React.FC = () => {
  const [empleados, setEmpleados] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [expandido, setExpandido] = useState<number | null>(null);
  const [detallePermisos, setDetallePermisos] = useState<Record<number, string[]>>({});
  const [accesoVoz, setAccesoVoz] = useState<Record<number, {
    codigo_empleado: number | null;
    tiene_pin: boolean;
    pin_actualizado_at: string | null;
    pin_bloqueado_hasta: string | null;
    intentos_pin_fallidos: number;
  }>>({});
  const [confirmarToggle, setConfirmarToggle] = useState<Usuario | null>(null);
  const [toggling, setToggling] = useState(false);
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);

  const mostrarToast = useCallback((m: string, t: 'exito' | 'error') => {
    setToast({ mensaje: m, tipo: t });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const cargarEmpleados = useCallback(async (silencioso = false) => {
    try {
      if (!silencioso) setLoading(true);
      const res = await fetch(`${API_URL}/api/usuarios?rol=empleado`, { headers: getHeaders() });
      const data = await res.json();
      if (data.success) setEmpleados(data.usuarios || []);
    } catch (error) {
      console.error('Error cargando empleados:', error);
    } finally {
      if (!silencioso) setLoading(false);
    }
  }, []);

  useEffect(() => { cargarEmpleados(); }, [cargarEmpleados]);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(() => cargarEmpleados(true), 60000);

  const cargarDetalle = useCallback(async (userId: number) => {
    try {
      const res = await fetch(`${API_URL}/api/usuarios/${userId}`, { headers: getHeaders() });
      const data = await res.json();
      if (data.success && data.usuario) {
        setDetallePermisos(prev => ({ ...prev, [userId]: data.usuario.permisos || [] }));
        setAccesoVoz(prev => ({
          ...prev,
          [userId]: {
            codigo_empleado: data.usuario.codigo_empleado ?? null,
            tiene_pin: !!data.usuario.tiene_pin,
            pin_actualizado_at: data.usuario.pin_actualizado_at ?? null,
            pin_bloqueado_hasta: data.usuario.pin_bloqueado_hasta ?? null,
            intentos_pin_fallidos: data.usuario.intentos_pin_fallidos ?? 0,
          },
        }));
      }
    } catch (error) {
      console.error('Error cargando detalle:', error);
    }
  }, []);

  const cargarPermisos = (userId: number) => {
    if (detallePermisos[userId]) return;
    cargarDetalle(userId);
  };

  const handleExpand = (id: number) => {
    if (expandido === id) {
      setExpandido(null);
    } else {
      setExpandido(id);
      cargarPermisos(id);
    }
  };

  const empleadosFiltrados = useMemo(() => {
    return empleados.filter(e => {
      const matchBusqueda = `${e.nombre} ${e.apellido}`.toLowerCase().includes(busqueda.toLowerCase()) || e.email.toLowerCase().includes(busqueda.toLowerCase());
      const matchEstado = filtroEstado === 'todos' || (filtroEstado === 'activo' ? e.activo : !e.activo);
      return matchBusqueda && matchEstado;
    });
  }, [empleados, busqueda, filtroEstado]);

  const toggleEstado = async () => {
    if (!confirmarToggle) return;
    try {
      setToggling(true);
      const nuevoEstado = !confirmarToggle.activo;
      const res = await fetch(`${API_URL}/api/usuarios/${confirmarToggle.id}/estado`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ activo: nuevoEstado }),
      });
      const data = await res.json();
      if (data.success) {
        setEmpleados(prev => prev.map(e => e.id === confirmarToggle.id ? { ...e, activo: nuevoEstado } : e));
        mostrarToast(`${confirmarToggle.nombre} ${nuevoEstado ? 'activado' : 'desactivado'}`, 'exito');
      } else {
        mostrarToast(data.message || 'Error al cambiar estado', 'error');
      }
    } catch {
      mostrarToast('Error de conexión', 'error');
    } finally {
      setToggling(false);
      setConfirmarToggle(null);
    }
  };

  const formatFecha = (f: string | null) => f ? new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Nunca';

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-[#1a2744] mx-auto" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Gestión de Usuarios</h2>
          <p className="text-sm text-gray-500 mt-1">Administra empleados y permisos</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 lista-escalonada">
        {[
          { icon: Users, val: empleados.filter(e => e.activo).length, label: 'Activos', bg: 'bg-green-50', color: 'text-green-600' },
          { icon: Users, val: empleados.filter(e => !e.activo).length, label: 'Inactivos', bg: 'bg-gray-100', color: 'text-gray-600' },
          { icon: Shield, val: empleados.length, label: 'Total empleados', bg: 'bg-blue-50', color: 'text-blue-600' },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 ${s.bg} rounded-lg flex items-center justify-center`}><s.icon size={20} className={s.color} /></div>
              <div><p className="text-2xl font-bold text-gray-800">{s.val}</p><p className="text-xs text-gray-500">{s.label}</p></div>
            </div>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder="Buscar por nombre o email..." value={busqueda} onChange={e => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
        </div>
        <select value={filtroEstado} onChange={e => setFiltroEstado(e.target.value)}
          className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-blue-500 cursor-pointer">
          <option value="todos">Todos</option>
          <option value="activo">Activos</option>
          <option value="inactivo">Inactivos</option>
        </select>
      </div>

      {/* Lista */}
      <div className="space-y-3">
        {empleadosFiltrados.length === 0 ? (
          <div className="bg-white rounded-xl py-16 text-center border border-gray-100">
            <Users size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-500">No se encontraron empleados</h3>
          </div>
        ) : empleadosFiltrados.map(emp => {
          const isExp = expandido === emp.id;
          const permisos = detallePermisos[emp.id] || [];
          return (
            <div key={emp.id} className={`bg-white rounded-xl border shadow-sm overflow-hidden ${!emp.activo ? 'border-gray-200 opacity-70' : 'border-gray-100'}`}>
              <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50" onClick={() => handleExpand(emp.id)}>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-[#1a2744] to-[#2a4060] rounded-xl flex items-center justify-center text-white text-xs font-bold">
                    {emp.nombre.charAt(0)}{emp.apellido?.charAt(0) || ''}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">{emp.nombre} {emp.apellido}</p>
                    <p className="text-xs text-gray-400">{emp.puesto || 'Empleado'} · {emp.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${emp.activo ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {emp.activo ? 'Activo' : 'Inactivo'}
                  </span>
                  {isExp ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                </div>
              </div>

              {isExp && (
                <div className="border-t border-gray-100 p-4 bg-gray-50/50 space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 lista-escalonada">
                    <div><p className="text-xs text-gray-500">Email</p><p className="text-sm font-medium flex items-center gap-1"><Mail size={12} className="text-gray-400" />{emp.email}</p></div>
                    <div><p className="text-xs text-gray-500">Teléfono</p><p className="text-sm font-medium flex items-center gap-1"><Phone size={12} className="text-gray-400" />{emp.telefono || 'No registrado'}</p></div>
                    <div><p className="text-xs text-gray-500">Alta</p><p className="text-sm font-medium">{formatFecha(emp.created_at)}</p></div>
                    <div><p className="text-xs text-gray-500">Último acceso</p><p className="text-sm font-medium">{formatFecha(emp.ultimo_acceso)}</p></div>
                  </div>

                  {/* Permisos */}
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-2 flex items-center gap-1"><Shield size={12} /> Módulos asignados</p>
                    <div className="flex flex-wrap gap-1.5">
                      {MODULOS_DISPONIBLES.map(m => {
                        const tiene = permisos.includes(m.key);
                        return (
                          <span key={m.key} className={`text-[10px] px-2.5 py-1 rounded-lg font-medium ${tiene ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-gray-50 text-gray-400 border border-gray-200 line-through'}`}>
                            {m.label}
                          </span>
                        );
                      })}
                      {permisos.length === 0 && <span className="text-xs text-gray-400">Cargando permisos...</span>}
                    </div>
                  </div>

                  {/* Acceso por voz (Alexa) */}
                  {accesoVoz[emp.id] && (
                    <AccesoVoz
                      usuarioId={emp.id}
                      codigoEmpleado={accesoVoz[emp.id].codigo_empleado}
                      tienePin={accesoVoz[emp.id].tiene_pin}
                      pinActualizadoAt={accesoVoz[emp.id].pin_actualizado_at}
                      pinBloqueadoHasta={accesoVoz[emp.id].pin_bloqueado_hasta}
                      intentosFallidos={accesoVoz[emp.id].intentos_pin_fallidos}
                      onActualizado={() => cargarDetalle(emp.id)}
                      onToast={mostrarToast}
                    />
                  )}

                  {/* Acciones */}
                  <div className="flex items-center justify-end pt-2 border-t border-gray-100">
                    <button onClick={(e) => { e.stopPropagation(); setConfirmarToggle(emp); }}
                      className={`flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-lg transition-colors ${emp.activo ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'}`}>
                      {emp.activo ? <><ToggleRight size={14} /> Desactivar</> : <><ToggleLeft size={14} /> Activar</>}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal confirmar toggle */}
      {confirmarToggle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm anim-velo" onClick={() => setConfirmarToggle(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center anim-pop">
            <div className={`w-12 h-12 mx-auto rounded-xl flex items-center justify-center mb-4 ${confirmarToggle.activo ? 'bg-red-50' : 'bg-green-50'}`}>
              {confirmarToggle.activo ? <ToggleRight size={24} className="text-red-500" /> : <ToggleLeft size={24} className="text-green-500" />}
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">
              {confirmarToggle.activo ? 'Desactivar empleado' : 'Activar empleado'}
            </h3>
            <p className="text-sm text-gray-500 mb-1">
              {confirmarToggle.activo
                ? `¿Desactivar a ${confirmarToggle.nombre}? Perderá acceso al sistema.`
                : `¿Reactivar a ${confirmarToggle.nombre}? Recuperará sus permisos.`}
            </p>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setConfirmarToggle(null)} className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200">Cancelar</button>
              <button onClick={toggleEstado} disabled={toggling}
                className={`flex-1 px-4 py-2.5 text-sm font-medium text-white rounded-xl disabled:opacity-50 ${confirmarToggle.activo ? 'bg-red-500 hover:bg-red-600' : 'bg-green-600 hover:bg-green-700'}`}>
                {toggling ? 'Procesando...' : confirmarToggle.activo ? 'Desactivar' : 'Activar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertTriangle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.mensaje}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionUsuarios;
