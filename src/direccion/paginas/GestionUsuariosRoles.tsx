import React, { useState, useMemo, useCallback, useEffect, useId } from 'react';
import {
  Users, Search, Check, AlertTriangle, Shield, Crown,
  ChevronDown, ChevronUp, Clock, Mail, ToggleLeft, ToggleRight,
  Activity, Eye, Loader2, Phone, Briefcase, Bike, Flame, Palette, RefreshCw
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import type { UserRole } from '../../types/user';
import { detallesLegibles, estiloEntidad, etiquetaRol, nombreActor } from '../../utils/etiquetasAuditoria';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = (): Record<string, string> => ({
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
  created_at: string;
  ultimo_acceso: string | null;
}

// Fila de GET /api/reportes/auditoria?entidad=usuario (Diseno_Bitacora.md §4)
interface LogAuditoria {
  id: number;
  usuario_nombre: string | null;
  usuario_apellido: string | null;
  usuario_rol: string | null;
  accion: string;
  entidad: string | null;
  entidad_id: number | null;
  detalles: string | null;
  created_at: string;
}

/** Respuesta tal como llega (detalles se normaliza a texto al recibirla) */
interface RespuestaLogs {
  success: boolean;
  message?: string;
  auditoria?: (Omit<LogAuditoria, 'detalles'> & { detalles: unknown })[];
}

interface Toast {
  msg: string;
  tipo: 'exito' | 'error';
}

interface ConfigRol {
  label: string;
  color: string;
  icon: LucideIcon;
}

// Record<UserRole, …>: si se agrega un rol, el compilador exige su etiqueta.
// El orden es el de la lista del modal "Cambiar rol".
const ROL_CONFIG: Record<UserRole, ConfigRol> = {
  cliente: { label: 'Cliente', color: 'bg-green-50 text-green-700', icon: Users },
  empleado: { label: 'Empleado', color: 'bg-blue-50 text-blue-700', icon: Shield },
  repartidor: { label: 'Repartidor', color: 'bg-amber-50 text-amber-700', icon: Bike },
  hornos: { label: 'Hornos', color: 'bg-orange-50 text-orange-700', icon: Flame },
  decoracion: { label: 'Decoración', color: 'bg-pink-50 text-pink-700', icon: Palette },
  gerencia: { label: 'Gerencia', color: 'bg-indigo-50 text-indigo-700', icon: Eye },
  direccion_general: { label: 'Dirección', color: 'bg-purple-50 text-purple-700', icon: Crown },
};

const esRolConocido = (rol: string): rol is UserRole => Object.prototype.hasOwnProperty.call(ROL_CONFIG, rol);

/** El rol llega de la API como texto: uno desconocido se muestra tal cual */
const configDeRol = (rol: string): ConfigRol =>
  esRolConocido(rol) ? ROL_CONFIG[rol] : { label: rol, color: 'bg-gray-50 text-gray-700', icon: Users };

const GestionUsuariosRoles: React.FC = () => {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [logs, setLogs] = useState<LogAuditoria[]>([]);
  const [cargandoUsuarios, setCargandoUsuarios] = useState(true);
  const [cargandoLogs, setCargandoLogs] = useState(false);
  const [errorLogs, setErrorLogs] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState('todos');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [expandido, setExpandido] = useState<number | null>(null);
  const [vistaLogs, setVistaLogs] = useState(false);
  const [modalCambiarRol, setModalCambiarRol] = useState<Usuario | null>(null);
  const [nuevoRol, setNuevoRol] = useState('');
  const [confirmarToggle, setConfirmarToggle] = useState<Usuario | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  const mostrarToast = useCallback((m: string, t: 'exito' | 'error') => {
    setToast({ msg: m, tipo: t });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const fetchUsuarios = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargandoUsuarios(true);
    try {
      const res = await fetch(`${API_URL}/api/usuarios`, { headers: getHeaders() });
      const data: { success: boolean; usuarios: Usuario[] } = await res.json();
      if (data.success) {
        setUsuarios(data.usuarios);
      } else if (!silencioso) {
        mostrarToast('Error al cargar usuarios', 'error');
      }
    } catch {
      if (!silencioso) mostrarToast('Error de conexión al cargar usuarios', 'error');
    } finally {
      if (!silencioso) setCargandoUsuarios(false);
    }
  }, [mostrarToast]);

  const fetchLogs = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCargandoLogs(true);
      setErrorLogs(null);
    }
    try {
      // Solo los movimientos sobre cuentas de usuario (rol, estado, acceso por voz)
      const res = await fetch(`${API_URL}/api/reportes/auditoria?entidad=usuario`, { headers: getHeaders() });
      const data: RespuestaLogs = await res.json();
      if (data.success) {
        setLogs((data.auditoria ?? []).map(l => ({ ...l, detalles: detallesLegibles(l.detalles) })));
        setErrorLogs(null);
      } else if (!silencioso) {
        setErrorLogs(data.message || 'No se pudo cargar la auditoría');
        mostrarToast('Error al cargar auditoría', 'error');
      }
    } catch {
      if (!silencioso) {
        setErrorLogs('No se pudo conectar con el servidor');
        mostrarToast('Error de conexión al cargar auditoría', 'error');
      }
    } finally {
      if (!silencioso) setCargandoLogs(false);
    }
  }, [mostrarToast]);

  useEffect(() => {
    fetchUsuarios();
  }, [fetchUsuarios]);

  useEffect(() => {
    if (vistaLogs) {
      fetchLogs();
    }
  }, [vistaLogs, fetchLogs]);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(() => {
    fetchUsuarios(true);
    if (vistaLogs) fetchLogs(true);
  }, 30000);

  const filtrados = useMemo(() => usuarios.filter(u => {
    const nombreCompleto = `${u.nombre} ${u.apellido}`.toLowerCase();
    const matchBusq = nombreCompleto.includes(busqueda.toLowerCase()) || u.email.toLowerCase().includes(busqueda.toLowerCase());
    const matchRol = filtroRol === 'todos' || u.rol === filtroRol;
    const matchEst = filtroEstado === 'todos'
      || (filtroEstado === 'activo' && u.activo)
      || (filtroEstado === 'inactivo' && !u.activo);
    return matchBusq && matchRol && matchEst;
  }), [usuarios, busqueda, filtroRol, filtroEstado]);

  const conteos = useMemo(() => ({
    total: usuarios.length,
    activos: usuarios.filter(u => u.activo).length,
    clientes: usuarios.filter(u => u.rol === 'cliente').length,
    empleados: usuarios.filter(u => u.rol === 'empleado').length,
    repartidores: usuarios.filter(u => u.rol === 'repartidor').length,
    hornos: usuarios.filter(u => u.rol === 'hornos').length,
    decoracion: usuarios.filter(u => u.rol === 'decoracion').length,
    gerencia: usuarios.filter(u => u.rol === 'gerencia').length,
    direccion: usuarios.filter(u => u.rol === 'direccion_general').length,
  }), [usuarios]);

  const idPanelLogs = useId();
  const idTituloLogs = useId();

  // Modal "Cambiar rol": Escape lo cierra (salvo mientras guarda)
  const idTituloCambiarRol = useId();
  useEffect(() => {
    if (!modalCambiarRol) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !guardando) setModalCambiarRol(null);
    };
    document.addEventListener('keydown', alTeclear);
    return () => document.removeEventListener('keydown', alTeclear);
  }, [modalCambiarRol, guardando]);

  const cambiarRol = async () => {
    if (!modalCambiarRol || !nuevoRol) return;
    setGuardando(true);
    try {
      const res = await fetch(`${API_URL}/api/usuarios/${modalCambiarRol.id}/rol`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ rol: nuevoRol }),
      });
      const data: { success: boolean; usuario: Usuario; message: string } = await res.json();
      if (data.success) {
        // El PUT solo devuelve algunos campos: se mezclan sobre el usuario existente
        setUsuarios(p => p.map(u => u.id === modalCambiarRol.id ? { ...u, ...data.usuario } : u));
        mostrarToast(data.message || `Rol de ${modalCambiarRol.nombre} cambiado a ${configDeRol(nuevoRol).label}`, 'exito');
      } else {
        mostrarToast(data.message || 'Error al cambiar rol', 'error');
      }
    } catch {
      mostrarToast('Error de conexión al cambiar rol', 'error');
    } finally {
      setGuardando(false);
      setModalCambiarRol(null);
      setNuevoRol('');
    }
  };

  const toggleEstado = async () => {
    if (!confirmarToggle) return;
    const nuevoActivo = !confirmarToggle.activo;
    setGuardando(true);
    try {
      const res = await fetch(`${API_URL}/api/usuarios/${confirmarToggle.id}/estado`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ activo: nuevoActivo }),
      });
      const data: { success: boolean; usuario: Usuario; message: string } = await res.json();
      if (data.success) {
        setUsuarios(p => p.map(u => u.id === confirmarToggle.id ? { ...u, ...data.usuario } : u));
        mostrarToast(data.message || `${confirmarToggle.nombre} ${nuevoActivo ? 'activado' : 'desactivado'}`, 'exito');
      } else {
        mostrarToast(data.message || 'Error al cambiar estado', 'error');
      }
    } catch {
      mostrarToast('Error de conexión al cambiar estado', 'error');
    } finally {
      setGuardando(false);
      setConfirmarToggle(null);
    }
  };

  const formatFecha = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
  const formatFechaHora = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Usuarios y Roles</h2>
          <p className="text-sm text-gray-500 mt-1">Control total de todos los usuarios del sistema</p>
        </div>
        <button
          type="button"
          onClick={() => setVistaLogs(!vistaLogs)}
          aria-expanded={vistaLogs}
          aria-controls={vistaLogs ? idPanelLogs : undefined}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors ${vistaLogs ? 'bg-purple-50 border-purple-200 text-purple-700' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'}`}
        >
          <Activity size={16} aria-hidden="true" /> Auditoría
        </button>
      </div>

      {/* Stats: 9 tarjetas → 3×3 y en una sola fila solo cuando caben (xl) */}
      <div className="grid grid-cols-3 xl:grid-cols-9 gap-3">
        {[
          { label: 'Total', val: conteos.total, color: 'bg-gray-100 text-gray-700' },
          { label: 'Activos', val: conteos.activos, color: 'bg-green-50 text-green-700' },
          { label: 'Clientes', val: conteos.clientes, color: 'bg-green-50 text-green-600' },
          { label: 'Empleados', val: conteos.empleados, color: 'bg-blue-50 text-blue-600' },
          { label: 'Repartidores', val: conteos.repartidores, color: 'bg-amber-50 text-amber-600' },
          { label: 'Hornos', val: conteos.hornos, color: 'bg-orange-50 text-orange-600' },
          { label: 'Decoración', val: conteos.decoracion, color: 'bg-pink-50 text-pink-600' },
          { label: 'Gerencia', val: conteos.gerencia, color: 'bg-indigo-50 text-indigo-600' },
          { label: 'Dirección', val: conteos.direccion, color: 'bg-purple-50 text-purple-600' },
        ].map((s) => (
          <div key={s.label} className={`p-3 rounded-xl text-center ${s.color}`}>
            <p className="text-xl font-bold">{cargandoUsuarios ? '-' : s.val}</p>
            <p className="text-[10px] font-medium">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Logs */}
      {vistaLogs && (
        <div id={idPanelLogs} className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-5 py-4 border-b border-gray-100">
            <h3 id={idTituloLogs} className="font-bold text-gray-800 flex items-center gap-2">
              <Activity size={16} className="text-purple-600" aria-hidden="true" /> Auditoría de cambios
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">Cambios de rol, de estado y de acceso por voz, con quién los hizo.</p>
          </div>
          {cargandoLogs ? (
            <div className="flex items-center justify-center py-10" role="status">
              <Loader2 size={24} className="animate-spin text-purple-500" aria-hidden="true" />
              <span className="ml-2 text-sm text-gray-500">Cargando auditoría...</span>
            </div>
          ) : errorLogs ? (
            <div role="alert" className="py-8 px-5 text-center">
              <p className="text-sm text-red-600">{errorLogs}</p>
              <button
                type="button"
                onClick={() => fetchLogs()}
                className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-purple-600 hover:bg-purple-50 px-3 py-2 rounded-lg transition-colors"
              >
                <RefreshCw size={14} aria-hidden="true" /> Reintentar
              </button>
            </div>
          ) : logs.length === 0 ? (
            <div className="py-10 text-center text-sm text-gray-400">No hay registros de auditoría</div>
          ) : (
            // Enfocable para recorrerla con el teclado (tiene su propio scroll)
            <ul
              tabIndex={0}
              aria-labelledby={idTituloLogs}
              className="divide-y divide-gray-50 max-h-72 overflow-y-auto rounded-b-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
            >
              {logs.map((l) => {
                const estilo = estiloEntidad(l.entidad);
                const Icono = estilo.icono;
                const rolActor = etiquetaRol(l.usuario_rol);
                return (
                  <li key={l.id} className="flex items-start gap-3 px-5 py-3">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${estilo.chip}`} aria-hidden="true">
                      <Icono size={14} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm text-gray-700 break-words">
                        <span className="font-semibold">{nombreActor(l.usuario_nombre, l.usuario_apellido)}</span>
                        {rolActor && <span className="text-gray-500"> ({rolActor})</span>}
                        {' · '}{l.accion}
                      </p>
                      {l.detalles && <p className="text-xs text-gray-500 break-words">{l.detalles}</p>}
                      <p className="text-[10px] text-gray-400 flex items-center gap-1">
                        <Clock size={10} aria-hidden="true" />{formatFechaHora(l.created_at)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Filtros */}
      <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Buscar por nombre o email..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
          />
        </div>
        <select
          value={filtroRol}
          onChange={(e) => setFiltroRol(e.target.value)}
          className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-purple-500 cursor-pointer"
        >
          <option value="todos">Todos los roles</option>
          <option value="cliente">Clientes</option>
          <option value="empleado">Empleados</option>
          <option value="repartidor">Repartidores</option>
          <option value="hornos">Hornos</option>
          <option value="decoracion">Decoración</option>
          <option value="gerencia">Gerencia</option>
          <option value="direccion_general">Dirección</option>
        </select>
        <select
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value)}
          className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-purple-500 cursor-pointer"
        >
          <option value="todos">Todos</option>
          <option value="activo">Activos</option>
          <option value="inactivo">Inactivos</option>
        </select>
      </div>

      {/* Lista */}
      <div className="space-y-2">
        {cargandoUsuarios ? (
          <div className="bg-white rounded-xl py-16 text-center border border-gray-100">
            <Loader2 size={48} className="mx-auto text-purple-400 mb-4 animate-spin" />
            <h3 className="text-lg font-semibold text-gray-500">Cargando usuarios...</h3>
          </div>
        ) : filtrados.length === 0 ? (
          <div className="bg-white rounded-xl py-16 text-center border border-gray-100">
            <Users size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-500">No se encontraron usuarios</h3>
          </div>
        ) : filtrados.map(u => {
          const isExp = expandido === u.id;
          const rolConf = configDeRol(u.rol);
          const nombreCompleto = `${u.nombre} ${u.apellido}`;
          const iniciales = `${u.nombre.charAt(0)}${u.apellido.charAt(0)}`;
          return (
            <div
              key={u.id}
              className={`bg-white rounded-xl border shadow-sm overflow-hidden ${!u.activo ? 'border-gray-200 opacity-70' : 'border-gray-100'}`}
            >
              <div
                className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50"
                onClick={() => setExpandido(isExp ? null : u.id)}
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-[#2d1b4e] to-[#5a3d7a] rounded-xl flex items-center justify-center text-white text-xs font-bold">
                    {iniciales}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">{nombreCompleto}</p>
                    <p className="text-xs text-gray-400">{u.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold ${rolConf.color}`}>
                    {rolConf.label}
                  </span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${u.activo ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {u.activo ? 'Activo' : 'Inactivo'}
                  </span>
                  {isExp ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                </div>
              </div>
              {isExp && (
                <div className="border-t border-gray-100 p-4 bg-gray-50/50 space-y-3">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 lista-escalonada">
                    <div>
                      <p className="text-xs text-gray-500">Email</p>
                      <p className="text-sm font-medium flex items-center gap-1">
                        <Mail size={12} className="text-gray-400" />{u.email}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Teléfono</p>
                      <p className="text-sm font-medium flex items-center gap-1">
                        <Phone size={12} className="text-gray-400" />{u.telefono || 'No registrado'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Puesto</p>
                      <p className="text-sm font-medium flex items-center gap-1">
                        <Briefcase size={12} className="text-gray-400" />{u.puesto || 'Sin puesto'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Rol actual</p>
                      <p className="text-sm font-medium">{rolConf.label}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Registro</p>
                      <p className="text-sm font-medium">{formatFecha(u.created_at)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Último acceso</p>
                      <p className="text-sm font-medium">{u.ultimo_acceso ? formatFechaHora(u.ultimo_acceso) : 'Nunca'}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                    <button
                      onClick={() => setConfirmarToggle(u)}
                      className={`flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-lg transition-colors ${u.activo ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'}`}
                    >
                      {u.activo ? <><ToggleRight size={14} /> Desactivar</> : <><ToggleLeft size={14} /> Activar</>}
                    </button>
                    <button
                      onClick={() => { setModalCambiarRol(u); setNuevoRol(u.rol); }}
                      className="flex items-center gap-2 text-xs font-medium text-purple-600 hover:bg-purple-50 px-3 py-2 rounded-lg transition-colors"
                    >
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
        // !mt-0: es hijo directo del space-y-6 de la página, que le sumaba
        // 24 px arriba y dejaba sin cubrir la franja superior
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 !mt-0">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm anim-velo" onClick={() => { if (!guardando) setModalCambiarRol(null); }} />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={idTituloCambiarRol}
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm max-h-[calc(100vh-2rem)] overflow-y-auto p-6 anim-pop"
          >
            <h3 id={idTituloCambiarRol} className="text-lg font-bold text-gray-800 mb-2">Cambiar rol</h3>
            <p className="text-sm text-gray-500 mb-4">
              Asignar nuevo rol a <span className="font-semibold">{modalCambiarRol.nombre} {modalCambiarRol.apellido}</span>
            </p>
            <div className="space-y-2 mb-6">
              {Object.entries(ROL_CONFIG).map(([key, conf]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setNuevoRol(key)}
                  disabled={guardando}
                  aria-pressed={nuevoRol === key}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${nuevoRol === key ? 'bg-purple-50 border-purple-300' : 'border-gray-200 hover:border-gray-300'}`}
                >
                  <span className={`inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full font-semibold ${conf.color}`}>
                    <conf.icon size={12} aria-hidden="true" />
                    {conf.label}
                  </span>
                  {nuevoRol === key && <Check size={14} className="ml-auto text-purple-600" />}
                </button>
              ))}
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setModalCambiarRol(null)}
                disabled={guardando}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={cambiarRol}
                disabled={guardando || nuevoRol === modalCambiarRol.rol}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-[#2d1b4e] rounded-xl hover:bg-[#3a2260] disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {guardando ? <><Loader2 size={14} className="animate-spin" /> Guardando...</> : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal confirmar toggle */}
      {confirmarToggle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm anim-velo" onClick={() => { if (!guardando) setConfirmarToggle(null); }} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center anim-pop">
            <div className={`w-12 h-12 mx-auto rounded-xl flex items-center justify-center mb-4 ${confirmarToggle.activo ? 'bg-red-50' : 'bg-green-50'}`}>
              {confirmarToggle.activo ? <ToggleRight size={24} className="text-red-500" /> : <ToggleLeft size={24} className="text-green-500" />}
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">
              {confirmarToggle.activo ? 'Desactivar usuario' : 'Activar usuario'}
            </h3>
            <p className="text-sm text-gray-500 mb-1">
              {confirmarToggle.activo
                ? `¿Desactivar a ${confirmarToggle.nombre}? Perderá acceso al sistema.`
                : `¿Reactivar a ${confirmarToggle.nombre}?`}
            </p>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setConfirmarToggle(null)}
                disabled={guardando}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={toggleEstado}
                disabled={guardando}
                className={`flex-1 px-4 py-2.5 text-sm font-medium text-white rounded-xl flex items-center justify-center gap-2 ${confirmarToggle.activo ? 'bg-red-500 hover:bg-red-600' : 'bg-green-600 hover:bg-green-700'} disabled:opacity-50`}
              >
                {guardando
                  ? <><Loader2 size={14} className="animate-spin" /> Guardando...</>
                  : confirmarToggle.activo ? 'Desactivar' : 'Activar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito'
              ? <Check size={18} className="text-green-600" />
              : <AlertTriangle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.msg}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionUsuariosRoles;
