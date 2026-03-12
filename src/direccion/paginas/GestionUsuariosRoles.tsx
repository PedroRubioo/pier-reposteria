import React, { useState, useMemo, useCallback } from 'react';
import {
  Users, Search, Check, AlertTriangle, Shield, Crown,
  ChevronDown, ChevronUp, Clock, Mail, ToggleLeft, ToggleRight, Activity, Eye
} from 'lucide-react';

interface Usuario {
  id: number; nombre: string; email: string; rol: 'cliente' | 'empleado' | 'gerencia' | 'direccion_general';
  estado: 'activo' | 'inactivo'; created_at: string; ultimo_acceso: string;
}

const ROL_CONFIG: Record<string, { label: string; color: string; icon: typeof Users }> = {
  cliente: { label: 'Cliente', color: 'bg-green-50 text-green-700', icon: Users },
  empleado: { label: 'Empleado', color: 'bg-blue-50 text-blue-700', icon: Shield },
  gerencia: { label: 'Gerencia', color: 'bg-indigo-50 text-indigo-700', icon: Eye },
  direccion_general: { label: 'Dirección', color: 'bg-purple-50 text-purple-700', icon: Crown },
};

const usuariosMock: Usuario[] = [
  { id: 1, nombre: 'María García López', email: 'maria.garcia@gmail.com', rol: 'cliente', estado: 'activo', created_at: '2025-10-15', ultimo_acceso: '2026-02-28T14:00:00' },
  { id: 2, nombre: 'Carlos Hernández', email: 'carlos.h@gmail.com', rol: 'cliente', estado: 'activo', created_at: '2025-11-20', ultimo_acceso: '2026-02-27T10:00:00' },
  { id: 3, nombre: 'Ana Martínez Pérez', email: 'ana.mp@gmail.com', rol: 'cliente', estado: 'activo', created_at: '2025-12-01', ultimo_acceso: '2026-02-28T09:00:00' },
  { id: 4, nombre: 'Sofía Méndez', email: 'sofia.m@gmail.com', rol: 'cliente', estado: 'activo', created_at: '2026-01-10', ultimo_acceso: '2026-02-25T08:00:00' },
  { id: 5, nombre: 'Jorge Ramírez', email: 'jorge.r@hotmail.com', rol: 'cliente', estado: 'inactivo', created_at: '2025-09-20', ultimo_acceso: '2026-01-15T12:00:00' },
  { id: 6, nombre: 'María López Hernández', email: 'maria@pier.com', rol: 'empleado', estado: 'activo', created_at: '2025-06-15', ultimo_acceso: '2026-02-28T14:30:00' },
  { id: 7, nombre: 'Carlos Vega Martínez', email: 'carlos.v@pier.com', rol: 'empleado', estado: 'activo', created_at: '2025-09-01', ultimo_acceso: '2026-02-28T12:00:00' },
  { id: 8, nombre: 'Alexander Hernández Meza', email: 'alexander@pier.com', rol: 'empleado', estado: 'activo', created_at: '2025-11-20', ultimo_acceso: '2026-02-27T18:00:00' },
  { id: 9, nombre: 'Ana Sofía Ruiz', email: 'ana.r@pier.com', rol: 'empleado', estado: 'inactivo', created_at: '2025-08-10', ultimo_acceso: '2026-01-15T10:00:00' },
  { id: 10, nombre: 'Itzel María Gómez Carrillo', email: 'gerencia@pier.com', rol: 'gerencia', estado: 'activo', created_at: '2025-06-01', ultimo_acceso: '2026-02-28T16:00:00' },
  { id: 11, nombre: 'Pedro Rubio Ángeles', email: 'direccion@pier.com', rol: 'direccion_general', estado: 'activo', created_at: '2025-06-01', ultimo_acceso: '2026-02-28T17:00:00' },
];

const logsMock = [
  { usuario: 'Pedro Rubio', accion: 'Cambió rol de Itzel Gómez a Gerencia', fecha: '2026-02-28T16:00:00' },
  { usuario: 'Pedro Rubio', accion: 'Desactivó cuenta de Ana Sofía Ruiz (empleado)', fecha: '2026-02-15T10:00:00' },
  { usuario: 'Itzel Gómez', accion: 'Dio de alta a Alexander Hernández como empleado', fecha: '2025-11-20T09:00:00' },
  { usuario: 'Pedro Rubio', accion: 'Creó cuenta de gerencia para Itzel Gómez', fecha: '2025-06-01T08:00:00' },
];

const GestionUsuariosRoles: React.FC = () => {
  const [usuarios, setUsuarios] = useState(usuariosMock);
  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState('todos');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [expandido, setExpandido] = useState<number | null>(null);
  const [vistaLogs, setVistaLogs] = useState(false);
  const [modalCambiarRol, setModalCambiarRol] = useState<Usuario | null>(null);
  const [nuevoRol, setNuevoRol] = useState('');
  const [confirmarToggle, setConfirmarToggle] = useState<Usuario | null>(null);
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);

  const mostrarToast = useCallback((m: string, t: 'exito' | 'error') => { setToast({ msg: m, tipo: t }); setTimeout(() => setToast(null), 3000); }, []);

  const filtrados = useMemo(() => usuarios.filter(u => {
    const matchBusq = u.nombre.toLowerCase().includes(busqueda.toLowerCase()) || u.email.toLowerCase().includes(busqueda.toLowerCase());
    const matchRol = filtroRol === 'todos' || u.rol === filtroRol;
    const matchEst = filtroEstado === 'todos' || u.estado === filtroEstado;
    return matchBusq && matchRol && matchEst;
  }), [usuarios, busqueda, filtroRol, filtroEstado]);

  const conteos = useMemo(() => ({
    total: usuarios.length, activos: usuarios.filter(u => u.estado === 'activo').length,
    clientes: usuarios.filter(u => u.rol === 'cliente').length, empleados: usuarios.filter(u => u.rol === 'empleado').length,
    gerencia: usuarios.filter(u => u.rol === 'gerencia').length, direccion: usuarios.filter(u => u.rol === 'direccion_general').length,
  }), [usuarios]);

  const cambiarRol = () => {
    if (!modalCambiarRol || !nuevoRol) return;
    setUsuarios(p => p.map(u => u.id === modalCambiarRol.id ? { ...u, rol: nuevoRol as any } : u));
    mostrarToast(`Rol de ${modalCambiarRol.nombre.split(' ')[0]} cambiado a ${ROL_CONFIG[nuevoRol]?.label}`, 'exito');
    setModalCambiarRol(null); setNuevoRol('');
  };

  const toggleEstado = () => {
    if (!confirmarToggle) return;
    const nuevo = confirmarToggle.estado === 'activo' ? 'inactivo' : 'activo';
    setUsuarios(p => p.map(u => u.id === confirmarToggle.id ? { ...u, estado: nuevo as any } : u));
    mostrarToast(`${confirmarToggle.nombre.split(' ')[0]} ${nuevo === 'activo' ? 'activado' : 'desactivado'}`, 'exito');
    setConfirmarToggle(null);
  };

  const formatFecha = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
  const formatFechaHora = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h2 className="text-2xl font-bold text-gray-800">Usuarios y Roles</h2><p className="text-sm text-gray-500 mt-1">Control total de todos los usuarios del sistema</p></div>
        <button onClick={() => setVistaLogs(!vistaLogs)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors ${vistaLogs ? 'bg-purple-50 border-purple-200 text-purple-700' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'}`}>
          <Activity size={16} /> Auditoría
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total', val: conteos.total, color: 'bg-gray-100 text-gray-700' },
          { label: 'Activos', val: conteos.activos, color: 'bg-green-50 text-green-700' },
          { label: 'Clientes', val: conteos.clientes, color: 'bg-green-50 text-green-600' },
          { label: 'Empleados', val: conteos.empleados, color: 'bg-blue-50 text-blue-600' },
          { label: 'Gerencia', val: conteos.gerencia, color: 'bg-indigo-50 text-indigo-600' },
          { label: 'Dirección', val: conteos.direccion, color: 'bg-purple-50 text-purple-600' },
        ].map((s, i) => (
          <div key={i} className={`p-3 rounded-xl text-center ${s.color}`}><p className="text-xl font-bold">{s.val}</p><p className="text-[10px] font-medium">{s.label}</p></div>
        ))}
      </div>

      {/* Logs */}
      {vistaLogs && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-5 py-4 border-b border-gray-100"><h3 className="font-bold text-gray-800 flex items-center gap-2"><Activity size={16} className="text-purple-600" /> Auditoría de cambios en roles</h3></div>
          <div className="divide-y divide-gray-50 max-h-48 overflow-y-auto">
            {logsMock.map((l, i) => (
              <div key={i} className="flex items-start gap-3 px-5 py-3">
                <div className="w-2 h-2 bg-purple-500 rounded-full mt-1.5 flex-shrink-0" />
                <div><p className="text-sm text-gray-700"><span className="font-semibold">{l.usuario}</span> {l.accion}</p><p className="text-[10px] text-gray-400 flex items-center gap-1"><Clock size={10} />{formatFechaHora(l.fecha)}</p></div>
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
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500" />
        </div>
        <select value={filtroRol} onChange={(e) => setFiltroRol(e.target.value)} className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-purple-500 cursor-pointer">
          <option value="todos">Todos los roles</option><option value="cliente">Clientes</option><option value="empleado">Empleados</option><option value="gerencia">Gerencia</option><option value="direccion_general">Dirección</option>
        </select>
        <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-purple-500 cursor-pointer">
          <option value="todos">Todos</option><option value="activo">Activos</option><option value="inactivo">Inactivos</option>
        </select>
      </div>

      {/* Lista */}
      <div className="space-y-2">
        {filtrados.length === 0 ? (
          <div className="bg-white rounded-xl py-16 text-center border border-gray-100"><Users size={48} className="mx-auto text-gray-300 mb-4" /><h3 className="text-lg font-semibold text-gray-500">No se encontraron usuarios</h3></div>
        ) : filtrados.map(u => {
          const isExp = expandido === u.id;
          const rolConf = ROL_CONFIG[u.rol];
          return (
            <div key={u.id} className={`bg-white rounded-xl border shadow-sm overflow-hidden ${u.estado === 'inactivo' ? 'border-gray-200 opacity-70' : 'border-gray-100'}`}>
              <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50" onClick={() => setExpandido(isExp ? null : u.id)}>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-[#2d1b4e] to-[#5a3d7a] rounded-xl flex items-center justify-center text-white text-xs font-bold">
                    {u.nombre.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">{u.nombre}</p>
                    <p className="text-xs text-gray-400">{u.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold ${rolConf.color}`}>{rolConf.label}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${u.estado === 'activo' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{u.estado === 'activo' ? 'Activo' : 'Inactivo'}</span>
                  {isExp ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                </div>
              </div>
              {isExp && (
                <div className="border-t border-gray-100 p-4 bg-gray-50/50 space-y-3">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div><p className="text-xs text-gray-500">Email</p><p className="text-sm font-medium flex items-center gap-1"><Mail size={12} className="text-gray-400" />{u.email}</p></div>
                    <div><p className="text-xs text-gray-500">Rol actual</p><p className="text-sm font-medium">{rolConf.label}</p></div>
                    <div><p className="text-xs text-gray-500">Registro</p><p className="text-sm font-medium">{formatFecha(u.created_at)}</p></div>
                    <div><p className="text-xs text-gray-500">Último acceso</p><p className="text-sm font-medium">{formatFechaHora(u.ultimo_acceso)}</p></div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                    <button onClick={() => setConfirmarToggle(u)}
                      className={`flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-lg transition-colors ${u.estado === 'activo' ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'}`}>
                      {u.estado === 'activo' ? <><ToggleRight size={14} /> Desactivar</> : <><ToggleLeft size={14} /> Activar</>}
                    </button>
                    <button onClick={() => { setModalCambiarRol(u); setNuevoRol(u.rol); }}
                      className="flex items-center gap-2 text-xs font-medium text-purple-600 hover:bg-purple-50 px-3 py-2 rounded-lg transition-colors">
                      <Crown size={14} /> Cambiar rol
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal cambiar rol */}
      {modalCambiarRol && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setModalCambiarRol(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-2">Cambiar rol</h3>
            <p className="text-sm text-gray-500 mb-4">Asignar nuevo rol a <span className="font-semibold">{modalCambiarRol.nombre}</span></p>
            <div className="space-y-2 mb-6">
              {Object.entries(ROL_CONFIG).map(([key, conf]) => (
                <button key={key} onClick={() => setNuevoRol(key)}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${nuevoRol === key ? 'bg-purple-50 border-purple-300' : 'border-gray-200 hover:border-gray-300'}`}>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${conf.color}`}>{conf.label}</span>
                  {nuevoRol === key && <Check size={14} className="ml-auto text-purple-600" />}
                </button>
              ))}
            </div>
            <div className="flex gap-3">
              <button onClick={() => setModalCambiarRol(null)} className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200">Cancelar</button>
              <button onClick={cambiarRol} className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-[#2d1b4e] rounded-xl hover:bg-[#3a2260]">Confirmar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal confirmar toggle */}
      {confirmarToggle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setConfirmarToggle(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className={`w-12 h-12 mx-auto rounded-xl flex items-center justify-center mb-4 ${confirmarToggle.estado === 'activo' ? 'bg-red-50' : 'bg-green-50'}`}>
              {confirmarToggle.estado === 'activo' ? <ToggleRight size={24} className="text-red-500" /> : <ToggleLeft size={24} className="text-green-500" />}
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">{confirmarToggle.estado === 'activo' ? 'Desactivar usuario' : 'Activar usuario'}</h3>
            <p className="text-sm text-gray-500 mb-1">
              {confirmarToggle.estado === 'activo' ? `¿Desactivar a ${confirmarToggle.nombre.split(' ')[0]}? Perderá acceso al sistema.` : `¿Reactivar a ${confirmarToggle.nombre.split(' ')[0]}?`}
            </p>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setConfirmarToggle(null)} className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200">Cancelar</button>
              <button onClick={toggleEstado} className={`flex-1 px-4 py-2.5 text-sm font-medium text-white rounded-xl ${confirmarToggle.estado === 'activo' ? 'bg-red-500 hover:bg-red-600' : 'bg-green-600 hover:bg-green-700'}`}>
                {confirmarToggle.estado === 'activo' ? 'Desactivar' : 'Activar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertTriangle size={18} className="text-red-600" />}<p className="text-sm font-medium">{toast.msg}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionUsuariosRoles;