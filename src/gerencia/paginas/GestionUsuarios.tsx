import React, { useState, useMemo, useCallback } from 'react';
import {
  Users, Search, X, Check, AlertTriangle, Plus, Edit3, Shield,
  ChevronDown, ChevronUp, Clock, Mail, Phone, ToggleLeft, ToggleRight,
  Package, Tags, Megaphone, ClipboardList, CreditCard, RotateCcw, MessageSquareWarning,
  StarHalf, BarChart3, Bell, Activity
} from 'lucide-react';

interface Empleado {
  id: number; nombre: string; email: string; telefono: string; puesto: string;
  estado: 'activo' | 'inactivo'; permisos: string[];
  created_at: string; ultimo_acceso: string;
  stats: { pedidosProcesados: number; tiempoRespuesta: number; eficiencia: number };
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

const empleadosMock: Empleado[] = [
  { id: 1, nombre: 'María López Hernández', email: 'maria@pier.com', telefono: '771-123-4567', puesto: 'Encargada de turno',
    estado: 'activo', permisos: ['categorias', 'productos', 'promociones', 'pedidos', 'pagos', 'reembolsos', 'quejas', 'resenas', 'reportes', 'notificaciones'],
    created_at: '2025-06-15T00:00:00', ultimo_acceso: '2026-02-28T14:30:00',
    stats: { pedidosProcesados: 342, tiempoRespuesta: 8, eficiencia: 95 } },
  { id: 2, nombre: 'Carlos Vega Martínez', email: 'carlos@pier.com', telefono: '771-234-5678', puesto: 'Pastelero / Operador',
    estado: 'activo', permisos: ['productos', 'pedidos', 'quejas'],
    created_at: '2025-09-01T00:00:00', ultimo_acceso: '2026-02-28T12:00:00',
    stats: { pedidosProcesados: 215, tiempoRespuesta: 12, eficiencia: 88 } },
  { id: 3, nombre: 'Alexander Hernández Meza', email: 'alexander@pier.com', telefono: '771-345-6789', puesto: 'Soporte y catálogo',
    estado: 'activo', permisos: ['categorias', 'productos', 'promociones', 'resenas', 'notificaciones'],
    created_at: '2025-11-20T00:00:00', ultimo_acceso: '2026-02-27T18:00:00',
    stats: { pedidosProcesados: 156, tiempoRespuesta: 6, eficiencia: 92 } },
  { id: 4, nombre: 'Ana Sofía Ruiz', email: 'ana@pier.com', telefono: '771-456-7890', puesto: 'Atención al cliente',
    estado: 'inactivo', permisos: ['pedidos', 'quejas', 'resenas', 'notificaciones'],
    created_at: '2025-08-10T00:00:00', ultimo_acceso: '2026-01-15T10:00:00',
    stats: { pedidosProcesados: 89, tiempoRespuesta: 15, eficiencia: 78 } },
];

const logsMock = [
  { empleado: 'María López', accion: 'Cambió estado de pedido PIER-0058 → En preparación', fecha: '2026-02-28T14:30:00' },
  { empleado: 'Carlos Vega', accion: 'Aprobó reembolso de pedido PIER-0051', fecha: '2026-02-28T12:15:00' },
  { empleado: 'Alexander Hernández', accion: 'Agregó producto "Cheesecake Maracuyá" al catálogo', fecha: '2026-02-28T10:00:00' },
  { empleado: 'María López', accion: 'Respondió queja TK-004 de Roberto Sánchez', fecha: '2026-02-27T16:00:00' },
  { empleado: 'Carlos Vega', accion: 'Creó promoción relámpago en Cheesecake Oreo', fecha: '2026-02-27T11:00:00' },
  { empleado: 'Alexander Hernández', accion: 'Envió notificación a todos los clientes', fecha: '2026-02-26T14:00:00' },
];

interface FormEmpleado { nombre: string; email: string; telefono: string; puesto: string; permisos: string[]; }
const formVacio: FormEmpleado = { nombre: '', email: '', telefono: '', puesto: '', permisos: [] };

const GestionUsuarios: React.FC = () => {
  const [empleados, setEmpleados] = useState(empleadosMock);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [expandido, setExpandido] = useState<number | null>(null);
  const [modalForm, setModalForm] = useState(false);
  const [editando, setEditando] = useState<Empleado | null>(null);
  const [form, setForm] = useState<FormEmpleado>(formVacio);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [vistaLogs, setVistaLogs] = useState(false);
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);
  const [confirmarToggle, setConfirmarToggle] = useState<Empleado | null>(null);

  const mostrarToast = useCallback((m: string, t: 'exito' | 'error') => { setToast({ mensaje: m, tipo: t }); setTimeout(() => setToast(null), 3000); }, []);

  const empleadosFiltrados = useMemo(() => {
    return empleados.filter(e => {
      const matchBusqueda = e.nombre.toLowerCase().includes(busqueda.toLowerCase()) || e.email.toLowerCase().includes(busqueda.toLowerCase());
      const matchEstado = filtroEstado === 'todos' || e.estado === filtroEstado;
      return matchBusqueda && matchEstado;
    });
  }, [empleados, busqueda, filtroEstado]);

  const abrirCrear = () => { setEditando(null); setForm(formVacio); setErrores({}); setModalForm(true); };
  const abrirEditar = (emp: Empleado) => {
    setEditando(emp);
    setForm({ nombre: emp.nombre, email: emp.email, telefono: emp.telefono, puesto: emp.puesto, permisos: [...emp.permisos] });
    setErrores({}); setModalForm(true);
  };

  const togglePermiso = (key: string) => {
    setForm(p => ({ ...p, permisos: p.permisos.includes(key) ? p.permisos.filter(k => k !== key) : [...p.permisos, key] }));
  };

  const validar = (): boolean => {
    const err: Record<string, string> = {};
    if (!form.nombre.trim()) err.nombre = 'Obligatorio';
    if (!form.email.trim()) err.email = 'Obligatorio';
    if (form.email && !form.email.includes('@')) err.email = 'Email no válido';
    if (!form.puesto.trim()) err.puesto = 'Obligatorio';
    if (form.permisos.length === 0) err.permisos = 'Asigna al menos un módulo';
    setErrores(err); return Object.keys(err).length === 0;
  };

  const guardar = () => {
    if (!validar()) return;
    if (editando) {
      setEmpleados(p => p.map(e => e.id === editando.id ? { ...e, nombre: form.nombre, email: form.email, telefono: form.telefono, puesto: form.puesto, permisos: form.permisos } : e));
      mostrarToast(`${form.nombre.split(' ')[0]} actualizado`, 'exito');
    } else {
      const nuevo: Empleado = {
        id: Math.max(...empleados.map(e => e.id), 0) + 1, ...form,
        estado: 'activo', created_at: new Date().toISOString(), ultimo_acceso: '',
        stats: { pedidosProcesados: 0, tiempoRespuesta: 0, eficiencia: 0 },
      };
      setEmpleados(p => [...p, nuevo]);
      mostrarToast(`${form.nombre.split(' ')[0]} dado de alta`, 'exito');
    }
    setModalForm(false);
  };

  const toggleEstado = () => {
    if (!confirmarToggle) return;
    const id = confirmarToggle.id;
    const nuevoEstado = confirmarToggle.estado === 'activo' ? 'inactivo' : 'activo';
    setEmpleados(p => p.map(e => e.id === id ? { ...e, estado: nuevoEstado as 'activo' | 'inactivo' } : e));
    mostrarToast(`${confirmarToggle.nombre.split(' ')[0]} ${nuevoEstado === 'activo' ? 'activado' : 'desactivado'}`, 'exito');
    setConfirmarToggle(null);
  };

  const formatFecha = (f: string) => f ? new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Nunca';
  const formatFechaHora = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Gestión de Usuarios</h2>
          <p className="text-sm text-gray-500 mt-1">Administra empleados, permisos y actividad</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setVistaLogs(!vistaLogs)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors ${vistaLogs ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'}`}>
            <Activity size={16} /> Logs
          </button>
          <button onClick={abrirCrear}
            className="flex items-center gap-2 bg-[#1a2744] text-white px-5 py-2.5 rounded-xl font-medium hover:bg-[#2a3b5c] transition-colors shadow-lg shadow-[#1a2744]/20">
            <Plus size={18} /> Nuevo Empleado
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Users, val: empleados.filter(e => e.estado === 'activo').length, label: 'Activos', bg: 'bg-green-50', color: 'text-green-600' },
          { icon: Users, val: empleados.filter(e => e.estado === 'inactivo').length, label: 'Inactivos', bg: 'bg-gray-100', color: 'text-gray-600' },
          { icon: Package, val: empleados.reduce((s, e) => s + e.stats.pedidosProcesados, 0), label: 'Pedidos totales', bg: 'bg-blue-50', color: 'text-blue-600' },
          { icon: Shield, val: `${Math.round(empleados.filter(e => e.estado === 'activo').reduce((s, e) => s + e.stats.eficiencia, 0) / empleados.filter(e => e.estado === 'activo').length)}%`, label: 'Eficiencia prom.', bg: 'bg-purple-50', color: 'text-purple-600' },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 ${s.bg} rounded-lg flex items-center justify-center`}><s.icon size={20} className={s.color} /></div>
              <div><p className="text-2xl font-bold text-gray-800">{s.val}</p><p className="text-xs text-gray-500">{s.label}</p></div>
            </div>
          </div>
        ))}
      </div>

      {/* Logs view */}
      {vistaLogs && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-5 py-4 border-b border-gray-100"><h3 className="font-bold text-gray-800 flex items-center gap-2"><Activity size={16} className="text-blue-600" /> Actividad reciente</h3></div>
          <div className="divide-y divide-gray-50 max-h-64 overflow-y-auto">
            {logsMock.map((log, i) => (
              <div key={i} className="flex items-start gap-3 px-5 py-3">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0" />
                <div>
                  <p className="text-sm text-gray-700"><span className="font-semibold">{log.empleado}</span> {log.accion}</p>
                  <p className="text-[10px] text-gray-400 flex items-center gap-1"><Clock size={10} /> {formatFechaHora(log.fecha)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder="Buscar por nombre o email..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
        </div>
        <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}
          className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-blue-500 cursor-pointer">
          <option value="todos">Todos</option><option value="activo">Activos</option><option value="inactivo">Inactivos</option>
        </select>
      </div>

      {/* Lista */}
      <div className="space-y-3">
        {empleadosFiltrados.length === 0 ? (
          <div className="bg-white rounded-xl py-16 text-center border border-gray-100"><Users size={48} className="mx-auto text-gray-300 mb-4" /><h3 className="text-lg font-semibold text-gray-500">No se encontraron empleados</h3></div>
        ) : empleadosFiltrados.map(emp => {
          const isExp = expandido === emp.id;
          return (
            <div key={emp.id} className={`bg-white rounded-xl border shadow-sm overflow-hidden ${emp.estado === 'inactivo' ? 'border-gray-200 opacity-70' : 'border-gray-100'}`}>
              <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50" onClick={() => setExpandido(isExp ? null : emp.id)}>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-[#1a2744] to-[#2a4060] rounded-xl flex items-center justify-center text-white text-xs font-bold">
                    {emp.nombre.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">{emp.nombre}</p>
                    <p className="text-xs text-gray-400">{emp.puesto} · {emp.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${emp.estado === 'activo' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {emp.estado === 'activo' ? 'Activo' : 'Inactivo'}
                  </span>
                  <span className="text-xs text-gray-400 hidden sm:block">{emp.permisos.length} módulos</span>
                  {isExp ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                </div>
              </div>

              {isExp && (
                <div className="border-t border-gray-100 p-4 bg-gray-50/50 space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div><p className="text-xs text-gray-500">Email</p><p className="text-sm font-medium flex items-center gap-1"><Mail size={12} className="text-gray-400" />{emp.email}</p></div>
                    <div><p className="text-xs text-gray-500">Teléfono</p><p className="text-sm font-medium flex items-center gap-1"><Phone size={12} className="text-gray-400" />{emp.telefono}</p></div>
                    <div><p className="text-xs text-gray-500">Alta</p><p className="text-sm font-medium">{formatFecha(emp.created_at)}</p></div>
                    <div><p className="text-xs text-gray-500">Último acceso</p><p className="text-sm font-medium">{formatFecha(emp.ultimo_acceso)}</p></div>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: 'Pedidos procesados', val: emp.stats.pedidosProcesados, color: 'bg-blue-50 text-blue-700' },
                      { label: 'Tiempo resp. (min)', val: emp.stats.tiempoRespuesta, color: 'bg-yellow-50 text-yellow-700' },
                      { label: 'Eficiencia', val: `${emp.stats.eficiencia}%`, color: emp.stats.eficiencia >= 90 ? 'bg-green-50 text-green-700' : 'bg-orange-50 text-orange-700' },
                    ].map((s, i) => (
                      <div key={i} className={`p-3 rounded-xl text-center ${s.color}`}>
                        <p className="text-xl font-bold">{s.val}</p>
                        <p className="text-[10px] font-medium">{s.label}</p>
                      </div>
                    ))}
                  </div>

                  {/* Permisos */}
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-2 flex items-center gap-1"><Shield size={12} /> Módulos asignados</p>
                    <div className="flex flex-wrap gap-1.5">
                      {MODULOS_DISPONIBLES.map(m => {
                        const tiene = emp.permisos.includes(m.key);
                        return (
                          <span key={m.key} className={`text-[10px] px-2.5 py-1 rounded-lg font-medium ${tiene ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-gray-50 text-gray-400 border border-gray-200 line-through'}`}>
                            {m.label}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Acciones */}
                  <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                    <button onClick={() => setConfirmarToggle(emp)}
                      className={`flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-lg transition-colors ${emp.estado === 'activo' ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'}`}>
                      {emp.estado === 'activo' ? <><ToggleRight size={14} /> Desactivar</> : <><ToggleLeft size={14} /> Activar</>}
                    </button>
                    <button onClick={() => abrirEditar(emp)}
                      className="flex items-center gap-2 text-xs font-medium text-blue-600 hover:bg-blue-50 px-3 py-2 rounded-lg transition-colors">
                      <Edit3 size={14} /> Editar permisos
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal crear/editar */}
      {modalForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setModalForm(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-800">{editando ? 'Editar empleado' : 'Nuevo empleado'}</h3>
              <button onClick={() => setModalForm(false)} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"><X size={18} /></button>
            </div>
            <div className="px-6 py-5 space-y-4 overflow-y-auto flex-1">
              {[
                { key: 'nombre', label: 'Nombre completo', placeholder: 'Ej: María López Hernández' },
                { key: 'email', label: 'Email', placeholder: 'empleado@pier.com' },
                { key: 'telefono', label: 'Teléfono', placeholder: '771-123-4567' },
                { key: 'puesto', label: 'Puesto', placeholder: 'Ej: Encargada de turno' },
              ].map(field => (
                <div key={field.key}>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">{field.label} <span className="text-red-500">*</span></label>
                  <input type="text" value={(form as any)[field.key]} onChange={(e) => setForm(p => ({ ...p, [field.key]: e.target.value }))}
                    placeholder={field.placeholder}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none ${errores[field.key] ? 'border-red-300' : 'border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500'}`} />
                  {errores[field.key] && <p className="text-xs text-red-500 mt-1">{errores[field.key]}</p>}
                </div>
              ))}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Módulos de acceso <span className="text-red-500">*</span></label>
                <div className="grid grid-cols-2 gap-2">
                  {MODULOS_DISPONIBLES.map(m => {
                    const activo = form.permisos.includes(m.key);
                    const Icon = m.icon;
                    return (
                      <button key={m.key} onClick={() => togglePermiso(m.key)} type="button"
                        className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all ${activo ? 'bg-blue-50 border-blue-300 text-blue-700' : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'}`}>
                        <Icon size={16} />
                        <span className="text-xs font-medium">{m.label}</span>
                        {activo && <Check size={12} className="ml-auto" />}
                      </button>
                    );
                  })}
                </div>
                {errores.permisos && <p className="text-xs text-red-500 mt-1">{errores.permisos}</p>}
                <div className="flex gap-2 mt-2">
                  <button onClick={() => setForm(p => ({ ...p, permisos: MODULOS_DISPONIBLES.map(m => m.key) }))} className="text-[10px] text-blue-600 font-medium">Seleccionar todos</button>
                  <button onClick={() => setForm(p => ({ ...p, permisos: [] }))} className="text-[10px] text-gray-400 font-medium">Quitar todos</button>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50/50">
              <button onClick={() => setModalForm(false)} className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50">Cancelar</button>
              <button onClick={guardar} className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1a2744] rounded-xl hover:bg-[#2a3b5c]">
                <Check size={16} /> {editando ? 'Guardar cambios' : 'Dar de alta'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal confirmar activar/desactivar */}
      {confirmarToggle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setConfirmarToggle(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className={`w-12 h-12 mx-auto rounded-xl flex items-center justify-center mb-4 ${confirmarToggle.estado === 'activo' ? 'bg-red-50' : 'bg-green-50'}`}>
              {confirmarToggle.estado === 'activo' ? <ToggleRight size={24} className="text-red-500" /> : <ToggleLeft size={24} className="text-green-500" />}
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">
              {confirmarToggle.estado === 'activo' ? 'Desactivar empleado' : 'Activar empleado'}
            </h3>
            <p className="text-sm text-gray-500 mb-1">
              {confirmarToggle.estado === 'activo'
                ? `¿Desactivar a ${confirmarToggle.nombre.split(' ')[0]}? Perderá acceso al sistema.`
                : `¿Reactivar a ${confirmarToggle.nombre.split(' ')[0]}? Recuperará sus permisos anteriores.`}
            </p>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setConfirmarToggle(null)} className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200">Cancelar</button>
              <button onClick={toggleEstado}
                className={`flex-1 px-4 py-2.5 text-sm font-medium text-white rounded-xl ${confirmarToggle.estado === 'activo' ? 'bg-red-500 hover:bg-red-600' : 'bg-green-600 hover:bg-green-700'}`}>
                {confirmarToggle.estado === 'activo' ? 'Desactivar' : 'Activar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50">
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