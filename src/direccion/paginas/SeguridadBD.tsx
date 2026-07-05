import { useState, useEffect } from 'react';
import {
  Shield, Users, Database, Lock, Unlock, Eye, ChevronDown, ChevronUp,
  RefreshCw, Check, X, AlertCircle, Play, FileText, Server, Key,
  ShieldCheck, ShieldX, Layers, Table2, ClipboardList
} from 'lucide-react';

// â”€â”€ Tipos â”€â”€
interface Rol {
  nombre: string;
  puede_login: boolean;
  crear_bd: boolean;
  crear_roles: boolean;
  limite_conexiones: number;
  descripcion: string;
}

interface Permiso {
  rol: string;
  esquema: string;
  tabla: string;
  permisos: string;
}

interface EsquemaPermiso {
  esquema: string;
  rol: string;
  uso: boolean;
  crear: boolean;
}

interface ResultadoPrueba {
  rol: string;
  operacion: string;
  tabla: string;
  permitido: boolean;
  mensaje: string;
}

interface HistorialItem {
  id: number;
  rol: string;
  operacion: string;
  tabla: string;
  resultado: string;
  ejecutado_por: string;
  created_at: string;
}

interface Resumen {
  roles_creados: number;
  permisos_asignados: number;
  esquemas: string[];
  tablas_por_esquema: { esquema: string; total: string }[];
  pruebas_realizadas: number;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// â”€â”€ Mapeo de roles para UI â”€â”€
const ROL_CONFIG: Record<string, { label: string; color: string; bg: string; icon: typeof Shield; mapea: string }> = {
  rol_consulta: {
    label: 'Consulta',
    color: 'text-blue-700',
    bg: 'bg-blue-50 border-blue-200',
    icon: Eye,
    mapea: 'Cliente'
  },
  rol_operacion: {
    label: 'OperaciÃ³n',
    color: 'text-amber-700',
    bg: 'bg-amber-50 border-amber-200',
    icon: Key,
    mapea: 'Empleado'
  },
  rol_admin: {
    label: 'Administrador',
    color: 'text-purple-700',
    bg: 'bg-purple-50 border-purple-200',
    icon: ShieldCheck,
    mapea: 'Gerencia / DirecciÃ³n'
  }
};

export default function SeguridadBD() {
  // â”€â”€ Estado general â”€â”€
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);
  const [seccionAbierta, setSeccionAbierta] = useState<'roles' | 'permisos' | 'pruebas' | 'historial'>('roles');

  // â”€â”€ Datos â”€â”€
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [roles, setRoles] = useState<Rol[]>([]);
  const [permisos, setPermisos] = useState<Permiso[]>([]);
  const [esquemas, setEsquemas] = useState<EsquemaPermiso[]>([]);
  const [historial, setHistorial] = useState<HistorialItem[]>([]);

  // â”€â”€ Loading â”€â”€
  const [cargandoRoles, setCargandoRoles] = useState(false);
  const [cargandoPermisos, setCargandoPermisos] = useState(false);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);

  // â”€â”€ Prueba de acceso â”€â”€
  const [rolPrueba, setRolPrueba] = useState('rol_consulta');
  const [operacionPrueba, setOperacionPrueba] = useState('SELECT');
  const [tablaPrueba, setTablaPrueba] = useState('tblproductos');
  const [probando, setProbando] = useState(false);
  const [resultadoPrueba, setResultadoPrueba] = useState<ResultadoPrueba | null>(null);
  const [tablasDisponibles, setTablasDisponibles] = useState<string[]>([]);

  // â”€â”€ Filtro de permisos â”€â”€
  const [filtroRol, setFiltroRol] = useState<string>('todos');

  const mostrarToast = (msg: string, tipo: 'exito' | 'error') => {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 4000);
  };

  const getToken = () => localStorage.getItem('pierreposteria_token');
  const headers = () => ({
    'Authorization': `Bearer ${getToken()}`,
    'Content-Type': 'application/json'
  });

  // â”€â”€ Cargar resumen al montar â”€â”€
  useEffect(() => {
    cargarResumen();
    cargarRoles();
    cargarTablas();
  }, []);

  const cargarResumen = async () => {
    try {
      const res = await fetch(`${API_URL}/api/seguridad-bd/resumen`, { headers: headers() });
      const data = await res.json();
      if (data.success) setResumen(data.resumen);
    } catch {
      // silencioso
    }
  };

  const cargarRoles = async () => {
    setCargandoRoles(true);
    try {
      const res = await fetch(`${API_URL}/api/seguridad-bd/roles`, { headers: headers() });
      const data = await res.json();
      if (data.success) setRoles(data.roles);
    } catch {
      mostrarToast('Error al cargar roles', 'error');
    } finally {
      setCargandoRoles(false);
    }
  };

  const cargarPermisos = async () => {
    setCargandoPermisos(true);
    try {
      const [permRes, esqRes] = await Promise.all([
        fetch(`${API_URL}/api/seguridad-bd/permisos`, { headers: headers() }),
        fetch(`${API_URL}/api/seguridad-bd/esquemas`, { headers: headers() })
      ]);
      const permData = await permRes.json();
      const esqData = await esqRes.json();
      if (permData.success) setPermisos(permData.permisos);
      if (esqData.success) setEsquemas(esqData.esquemas);
    } catch {
      mostrarToast('Error al cargar permisos', 'error');
    } finally {
      setCargandoPermisos(false);
    }
  };

  const cargarTablas = async () => {
    try {
      const res = await fetch(`${API_URL}/api/backups/tablas`, { headers: headers() });
      const data = await res.json();
      if (data.success) setTablasDisponibles(data.tablas.map((t: { nombre: string }) => t.nombre));
    } catch {
      // fallback
      setTablasDisponibles([
        'tblusuarios', 'tblproductos', 'tblcategorias', 'tblpedidos', 'tblpedido_items',
        'tblpagos', 'tblreembolsos', 'tblresenas', 'tblquejas', 'tblpromociones',
        'tblnotificaciones', 'tblcarrito_items', 'tblfavoritos', 'tblsorteos',
        'tblconfiguracion_sistema', 'tblauditoria', 'tbltokens_blacklist', 'tblcodigos_verificacion',
        'tblcontacto_mensajes', 'tblnotificaciones_envios', 'tblresena_likes'
      ]);
    }
  };

  const probarAcceso = async () => {
    setProbando(true);
    setResultadoPrueba(null);
    try {
      const res = await fetch(`${API_URL}/api/seguridad-bd/probar-acceso`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ rol: rolPrueba, operacion: operacionPrueba, tabla: tablaPrueba })
      });
      const data = await res.json();
      if (data.success) {
        setResultadoPrueba(data.resultado);
        mostrarToast(data.resultado.permitido ? 'Acceso PERMITIDO' : 'Acceso DENEGADO', data.resultado.permitido ? 'exito' : 'error');
      }
    } catch {
      mostrarToast('Error al probar acceso', 'error');
    } finally {
      setProbando(false);
    }
  };

  const cargarHistorial = async () => {
    setCargandoHistorial(true);
    try {
      const res = await fetch(`${API_URL}/api/seguridad-bd/historial`, { headers: headers() });
      const data = await res.json();
      if (data.success) setHistorial(data.historial);
    } catch {
      mostrarToast('Error al cargar historial', 'error');
    } finally {
      setCargandoHistorial(false);
    }
  };

  // â”€â”€ Permisos filtrados â”€â”€
  const permisosFiltrados = filtroRol === 'todos' ? permisos : permisos.filter(p => p.rol === filtroRol);

  // â”€â”€ Agrupar permisos por esquema â”€â”€
  const permisosAgrupados = permisosFiltrados.reduce((acc, p) => {
    if (!acc[p.esquema]) acc[p.esquema] = [];
    acc[p.esquema].push(p);
    return acc;
  }, {} as Record<string, Permiso[]>);

  return (
    <div className="space-y-6">
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {/* HEADER                                    */}
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="bg-gradient-to-r from-[#2d1b4e] to-[#5a3d7a] rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-white/15 rounded-xl flex items-center justify-center">
                <Shield size={22} className="text-purple-300" />
              </div>
              <h1 className="text-2xl font-bold">Seguridad de Base de Datos</h1>
            </div>
            <p className="text-white/70 text-sm">
              AdministraciÃ³n de roles, permisos GRANT/REVOKE y pruebas de acceso â€” PostgreSQL Neon
            </p>
          </div>
          <div className="hidden md:flex items-center gap-4">
            {resumen && (
              <>
                <div className="text-center px-4 py-2 bg-white/10 rounded-xl">
                  <p className="text-2xl font-bold">{resumen.roles_creados}</p>
                  <p className="text-[10px] text-white/60 uppercase tracking-wide">Roles</p>
                </div>
                <div className="text-center px-4 py-2 bg-white/10 rounded-xl">
                  <p className="text-2xl font-bold">{resumen.permisos_asignados}</p>
                  <p className="text-[10px] text-white/60 uppercase tracking-wide">Permisos</p>
                </div>
                <div className="text-center px-4 py-2 bg-white/10 rounded-xl">
                  <p className="text-2xl font-bold">{resumen.esquemas.length}</p>
                  <p className="text-[10px] text-white/60 uppercase tracking-wide">Esquemas</p>
                </div>
                <div className="text-center px-4 py-2 bg-white/10 rounded-xl">
                  <p className="text-2xl font-bold">{resumen.pruebas_realizadas}</p>
                  <p className="text-[10px] text-white/60 uppercase tracking-wide">Pruebas</p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {/* SECCIÃ“N 1: ROLES DE BD                   */}
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <button
          onClick={() => { setSeccionAbierta(seccionAbierta === 'roles' ? 'roles' : 'roles'); cargarRoles(); }}
          className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50/50 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
              <Users size={16} className="text-purple-600" />
            </div>
            <div className="text-left">
              <h3 className="font-bold text-gray-800">Roles de Base de Datos</h3>
              <p className="text-xs text-gray-500">3 roles PostgreSQL con principio de mÃ­nimo privilegio</p>
            </div>
          </div>
          {seccionAbierta === 'roles' ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
        </button>

        {seccionAbierta === 'roles' && (
          <div className="border-t border-gray-100 p-6">
            {cargandoRoles ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCw size={20} className="animate-spin text-gray-400" />
              </div>
            ) : roles.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {roles.map((rol) => {
                  const config = ROL_CONFIG[rol.nombre];
                  if (!config) return null;
                  const Icon = config.icon;
                  return (
                    <div key={rol.nombre} className={`rounded-xl border p-5 ${config.bg} transition-all hover:shadow-md`}>
                      <div className="flex items-center gap-3 mb-4">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center bg-white/80`}>
                          <Icon size={20} className={config.color} />
                        </div>
                        <div>
                          <h4 className={`font-bold ${config.color}`}>{config.label}</h4>
                          <p className="text-[11px] text-gray-500 font-mono">{rol.nombre}</p>
                        </div>
                      </div>

                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Mapea a:</span>
                          <span className="font-semibold text-gray-800">{config.mapea}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Login:</span>
                          <span>{rol.puede_login ? <Check size={16} className="text-green-600" /> : <X size={16} className="text-red-500" />}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Crear BD:</span>
                          <span>{rol.crear_bd ? <Check size={16} className="text-green-600" /> : <X size={16} className="text-red-500" />}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Crear Roles:</span>
                          <span>{rol.crear_roles ? <Check size={16} className="text-green-600" /> : <X size={16} className="text-red-500" />}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">MÃ¡x. conexiones:</span>
                          <span className="font-semibold text-gray-800">{rol.limite_conexiones === -1 ? 'Sin lÃ­mite' : rol.limite_conexiones}</span>
                        </div>
                      </div>

                      {rol.descripcion && (
                        <p className="mt-3 pt-3 border-t border-gray-200/50 text-xs text-gray-500 italic">{rol.descripcion}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8">
                <Shield size={32} className="mx-auto text-gray-300 mb-2" />
                <p className="text-sm text-gray-500">No se encontraron roles. Ejecuta el script SQL primero.</p>
              </div>
            )}

            {/* Esquemas */}
            {roles.length > 0 && (
              <div className="mt-6 pt-6 border-t border-gray-100">
                <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <Layers size={16} className="text-purple-500" />
                  Esquemas configurados
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {resumen?.tablas_por_esquema.map((e) => (
                    <div key={e.esquema} className="flex items-center justify-between px-4 py-3 bg-gray-50 rounded-xl border border-gray-100">
                      <div className="flex items-center gap-2">
                        <Database size={14} className="text-gray-400" />
                        <span className="font-mono text-sm font-semibold text-gray-700">{e.esquema}</span>
                      </div>
                      <span className="text-xs text-gray-500">{e.total} tablas</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {/* SECCIÃ“N 2: PERMISOS GRANT/REVOKE          */}
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <button
          onClick={() => { setSeccionAbierta(seccionAbierta === 'permisos' ? 'roles' : 'permisos'); if (permisos.length === 0) cargarPermisos(); }}
          className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50/50 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
              <Lock size={16} className="text-amber-600" />
            </div>
            <div className="text-left">
              <h3 className="font-bold text-gray-800">Permisos GRANT / REVOKE</h3>
              <p className="text-xs text-gray-500">Detalle de permisos por rol, esquema y tabla</p>
            </div>
          </div>
          {seccionAbierta === 'permisos' ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
        </button>

        {seccionAbierta === 'permisos' && (
          <div className="border-t border-gray-100 p-6">
            {cargandoPermisos ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCw size={20} className="animate-spin text-gray-400" />
              </div>
            ) : (
              <>
                {/* Filtro */}
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-sm text-gray-600">Filtrar por rol:</span>
                  <div className="flex gap-1">
                    {[{ key: 'todos', label: 'Todos' }, { key: 'rol_consulta', label: 'Consulta' }, { key: 'rol_operacion', label: 'OperaciÃ³n' }, { key: 'rol_admin', label: 'Admin' }].map(f => (
                      <button
                        key={f.key}
                        onClick={() => setFiltroRol(f.key)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                          filtroRol === f.key
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <button onClick={cargarPermisos} className="ml-auto text-xs text-purple-600 hover:text-purple-800 flex items-center gap-1">
                    <RefreshCw size={12} /> Recargar
                  </button>
                </div>

                {/* Permisos de esquema */}
                {esquemas.length > 0 && (
                  <div className="mb-4">
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Acceso a Esquemas</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-gray-50">
                            <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Esquema</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Rol</th>
                            <th className="px-3 py-2 text-center text-xs font-semibold text-gray-600">USAGE</th>
                            <th className="px-3 py-2 text-center text-xs font-semibold text-gray-600">CREATE</th>
                          </tr>
                        </thead>
                        <tbody>
                          {esquemas
                            .filter(e => filtroRol === 'todos' || e.rol === filtroRol)
                            .map((e, i) => (
                            <tr key={i} className="border-t border-gray-100 hover:bg-gray-50/50">
                              <td className="px-3 py-2 font-mono text-xs">{e.esquema}</td>
                              <td className="px-3 py-2">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${ROL_CONFIG[e.rol]?.bg || 'bg-gray-100'} ${ROL_CONFIG[e.rol]?.color || 'text-gray-600'}`}>
                                  {ROL_CONFIG[e.rol]?.label || e.rol}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-center">{e.uso ? <Check size={14} className="mx-auto text-green-600" /> : <X size={14} className="mx-auto text-red-400" />}</td>
                              <td className="px-3 py-2 text-center">{e.crear ? <Check size={14} className="mx-auto text-green-600" /> : <X size={14} className="mx-auto text-red-400" />}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Permisos por tabla agrupados por esquema */}
                {Object.entries(permisosAgrupados).map(([esquema, perms]) => (
                  <div key={esquema} className="mb-4">
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1">
                      <Table2 size={12} /> Esquema: {esquema} ({perms.length} registros)
                    </h4>
                    <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
                      <table className="w-full text-sm">
                        <thead className="sticky top-0">
                          <tr className="bg-gray-50">
                            <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Tabla</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Rol</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Permisos</th>
                          </tr>
                        </thead>
                        <tbody>
                          {perms.map((p, i) => (
                            <tr key={i} className="border-t border-gray-100 hover:bg-gray-50/50">
                              <td className="px-3 py-1.5 font-mono text-xs text-gray-700">{p.tabla}</td>
                              <td className="px-3 py-1.5">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${ROL_CONFIG[p.rol]?.bg || 'bg-gray-100'} ${ROL_CONFIG[p.rol]?.color || 'text-gray-600'}`}>
                                  {ROL_CONFIG[p.rol]?.label || p.rol}
                                </span>
                              </td>
                              <td className="px-3 py-1.5">
                                <div className="flex flex-wrap gap-1">
                                  {p.permisos.split(', ').map(perm => (
                                    <span key={perm} className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                                      perm === 'SELECT' ? 'bg-blue-100 text-blue-700' :
                                      perm === 'INSERT' ? 'bg-green-100 text-green-700' :
                                      perm === 'UPDATE' ? 'bg-amber-100 text-amber-700' :
                                      perm === 'DELETE' ? 'bg-red-100 text-red-700' :
                                      'bg-purple-100 text-purple-700'
                                    }`}>
                                      {perm}
                                    </span>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}

                {permisos.length === 0 && !cargandoPermisos && (
                  <p className="text-sm text-gray-400 text-center py-4">Cargando permisos...</p>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {/* SECCIÃ“N 3: PRUEBAS DE ACCESO              */}
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <button
          onClick={() => setSeccionAbierta(seccionAbierta === 'pruebas' ? 'roles' : 'pruebas')}
          className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50/50 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
              <Play size={16} className="text-green-600" />
            </div>
            <div className="text-left">
              <h3 className="font-bold text-gray-800">Prueba de Acceso en Vivo</h3>
              <p className="text-xs text-gray-500">Verifica permisos permitidos y denegados en tiempo real</p>
            </div>
          </div>
          {seccionAbierta === 'pruebas' ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
        </button>

        {seccionAbierta === 'pruebas' && (
          <div className="border-t border-gray-100 p-6 space-y-4">
            {/* Selector de prueba */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Seleccionar Rol */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Rol PostgreSQL</label>
                <select
                  value={rolPrueba}
                  onChange={(e) => setRolPrueba(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-300 focus:border-purple-400"
                >
                  <option value="rol_consulta">rol_consulta (Cliente)</option>
                  <option value="rol_operacion">rol_operacion (Empleado)</option>
                  <option value="rol_admin">rol_admin (Admin)</option>
                </select>
              </div>

              {/* Seleccionar OperaciÃ³n */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">OperaciÃ³n SQL</label>
                <select
                  value={operacionPrueba}
                  onChange={(e) => setOperacionPrueba(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-300 focus:border-purple-400"
                >
                  <option value="SELECT">SELECT (Leer)</option>
                  <option value="INSERT">INSERT (Insertar)</option>
                  <option value="UPDATE">UPDATE (Actualizar)</option>
                  <option value="DELETE">DELETE (Eliminar)</option>
                </select>
              </div>

              {/* Seleccionar Tabla */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Tabla (esquema core)</label>
                <select
                  value={tablaPrueba}
                  onChange={(e) => setTablaPrueba(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-300 focus:border-purple-400"
                >
                  {tablasDisponibles.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* BotÃ³n ejecutar */}
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-500">
                La prueba usa <span className="font-mono bg-gray-100 px-1 rounded">has_table_privilege()</span> â€” no ejecuta queries reales
              </p>
              <button
                onClick={probarAcceso}
                disabled={probando}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  probando
                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    : 'bg-purple-600 text-white hover:bg-purple-700 hover:shadow-lg'
                }`}
              >
                {probando ? <RefreshCw size={16} className="animate-spin" /> : <Play size={16} />}
                {probando ? 'Verificando...' : 'Ejecutar prueba'}
              </button>
            </div>

            {/* Resultado */}
            {resultadoPrueba && (
              <div className={`flex items-start gap-3 p-4 rounded-xl border ${
                resultadoPrueba.permitido
                  ? 'bg-green-50 border-green-200'
                  : 'bg-red-50 border-red-200'
              }`}>
                {resultadoPrueba.permitido ? (
                  <ShieldCheck size={24} className="text-green-600 flex-shrink-0 mt-0.5" />
                ) : (
                  <ShieldX size={24} className="text-red-600 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <p className={`font-bold ${resultadoPrueba.permitido ? 'text-green-800' : 'text-red-800'}`}>
                    {resultadoPrueba.permitido ? 'ACCESO PERMITIDO' : 'ACCESO DENEGADO'}
                  </p>
                  <p className={`text-sm mt-0.5 ${resultadoPrueba.permitido ? 'text-green-700' : 'text-red-700'}`}>
                    {resultadoPrueba.mensaje}
                  </p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <span className="px-2 py-0.5 bg-white/80 rounded text-xs font-mono">
                      Rol: {resultadoPrueba.rol}
                    </span>
                    <span className="px-2 py-0.5 bg-white/80 rounded text-xs font-mono">
                      {resultadoPrueba.operacion} â†’ {resultadoPrueba.tabla}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Pruebas rÃ¡pidas sugeridas */}
            <div className="pt-4 border-t border-gray-100">
              <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Pruebas sugeridas</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {[
                  { rol: 'rol_consulta', op: 'SELECT', tabla: 'tblproductos', expect: true, desc: 'Cliente lee productos' },
                  { rol: 'rol_consulta', op: 'INSERT', tabla: 'tblproductos', expect: false, desc: 'Cliente intenta insertar producto' },
                  { rol: 'rol_operacion', op: 'UPDATE', tabla: 'tblpedidos', expect: true, desc: 'Empleado actualiza pedido' },
                  { rol: 'rol_operacion', op: 'DELETE', tabla: 'tblpedidos', expect: false, desc: 'Empleado intenta eliminar pedido' },
                  { rol: 'rol_operacion', op: 'SELECT', tabla: 'tblauditoria', expect: false, desc: 'Empleado intenta ver auditorÃ­a' },
                  { rol: 'rol_admin', op: 'DELETE', tabla: 'tblauditoria', expect: true, desc: 'Admin elimina en auditorÃ­a' },
                ].map((test, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setRolPrueba(test.rol);
                      setOperacionPrueba(test.op);
                      setTablaPrueba(test.tabla);
                    }}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg border border-gray-100 hover:border-purple-200 hover:bg-purple-50/30 transition-all text-left"
                  >
                    {test.expect ? (
                      <Unlock size={14} className="text-green-500 flex-shrink-0" />
                    ) : (
                      <Lock size={14} className="text-red-400 flex-shrink-0" />
                    )}
                    <div>
                      <p className="text-xs font-medium text-gray-700">{test.desc}</p>
                      <p className="text-[10px] text-gray-400 font-mono">{test.rol} â†’ {test.op} core.{test.tabla}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {/* SECCIÃ“N 4: HISTORIAL DE PRUEBAS           */}
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <button
          onClick={() => { setSeccionAbierta(seccionAbierta === 'historial' ? 'roles' : 'historial'); cargarHistorial(); }}
          className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50/50 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">
              <ClipboardList size={16} className="text-indigo-600" />
            </div>
            <div className="text-left">
              <h3 className="font-bold text-gray-800">Historial de Pruebas</h3>
              <p className="text-xs text-gray-500">Registro de todas las pruebas de acceso realizadas</p>
            </div>
          </div>
          {seccionAbierta === 'historial' ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
        </button>

        {seccionAbierta === 'historial' && (
          <div className="border-t border-gray-100 p-6">
            {cargandoHistorial ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCw size={20} className="animate-spin text-gray-400" />
              </div>
            ) : historial.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Fecha</th>
                      <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Rol</th>
                      <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">OperaciÃ³n</th>
                      <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600">Tabla</th>
                      <th className="px-3 py-2 text-center text-xs font-semibold text-gray-600">Resultado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historial.map((h) => (
                      <tr key={h.id} className="border-t border-gray-100 hover:bg-gray-50/50">
                        <td className="px-3 py-2 text-xs text-gray-500">
                          {new Date(h.created_at).toLocaleString('es-MX', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="px-3 py-2">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${ROL_CONFIG[h.rol]?.bg || 'bg-gray-100'} ${ROL_CONFIG[h.rol]?.color || 'text-gray-600'}`}>
                            {ROL_CONFIG[h.rol]?.label || h.rol}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-mono text-xs">{h.operacion}</td>
                        <td className="px-3 py-2 font-mono text-xs">{h.tabla}</td>
                        <td className="px-3 py-2 text-center">
                          {h.resultado === 'PERMITIDO' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-700">
                              <Check size={10} /> PERMITIDO
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">
                              <X size={10} /> DENEGADO
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8">
                <FileText size={32} className="mx-auto text-gray-300 mb-2" />
                <p className="text-sm text-gray-500">No hay pruebas registradas aÃºn</p>
                <p className="text-xs text-gray-400">Ejecuta una prueba de acceso para generar registros</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {/* INFO: ACCESO LOCAL VS REMOTO              */}
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Server size={16} className="text-gray-500" />
          Acceso Local vs Remoto
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full" />
              <h4 className="font-semibold text-blue-800 text-sm">ConexiÃ³n Local</h4>
            </div>
            <p className="text-xs text-blue-700">pgAdmin 4 â†’ <span className="font-mono">localhost:5432</span></p>
            <p className="text-xs text-blue-600 mt-1">PostgreSQL 18 instalado localmente. Sin SSL requerido. Desarrollo y pruebas.</p>
          </div>
          <div className="p-4 bg-green-50 rounded-xl border border-green-100">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <h4 className="font-semibold text-green-800 text-sm">ConexiÃ³n Remota (ProducciÃ³n)</h4>
            </div>
            <p className="text-xs text-green-700">pgAdmin 4 / Backend â†’ <span className="font-mono">Neon PostgreSQL</span></p>
            <p className="text-xs text-green-600 mt-1">SSL requerido (<span className="font-mono">sslmode=require</span>). ProducciÃ³n en la nube. Acceso vÃ­a endpoint pooler.</p>
          </div>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${
            toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertCircle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.msg}</p>
            <button onClick={() => setToast(null)} className="ml-2 text-gray-400 hover:text-gray-600"><X size={14} /></button>
          </div>
        </div>
      )}
    </div>
  );
}