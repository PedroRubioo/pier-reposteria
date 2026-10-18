import { useState, useMemo, useCallback, useEffect, useId, type FormEvent, type ReactNode } from 'react';
import { Check, Copy, History, KeyRound, Mic, RefreshCw, Search, UserPlus, Users } from 'lucide-react';
import AccesoVoz from '../../components/AccesoVoz';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import Pestanas, { PanelPestana } from '../../components/admin/Pestanas';
import { usePestanaUrl } from '../../components/admin/usePestanaUrl';
import Boton from '../../components/admin/Boton';
import Insignia from '../../components/admin/Insignia';
import EstadoVacio from '../../components/admin/EstadoVacio';
import Aviso from '../../components/admin/Aviso';
import Dialogo from '../../components/admin/Dialogo';
import { clasesTabla } from '../../components/admin/clasesTabla';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { useAuth } from '../../context/AuthContext';
import { useAreaPersonal } from '../../Empleado/turno/turno';
import type { UserRole } from '../../types/user';
import { decodificarSanitizado, detallesLegibles, nombreActor } from '../../utils/etiquetasAuditoria';
import { telefonoEditable, telefonoLegible } from '../../utils/telefono';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = (): Record<string, string> => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

// Fila de GET /api/usuarios
interface Usuario {
  id: number;
  nombre: string;
  apellido: string | null;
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

interface RespuestaApi {
  success: boolean;
  message?: string;
}

interface RespuestaUsuarios extends RespuestaApi {
  usuarios?: Usuario[];
}

/** Respuesta tal como llega (detalles se normaliza a texto al recibirla) */
interface RespuestaLogs extends RespuestaApi {
  auditoria?: (Omit<LogAuditoria, 'detalles'> & { detalles: unknown })[];
}

// POST /api/usuarios (contrato Diseno_Panel_Direccion.md §4.4) y POST
// /api/usuarios/:id/contrasena-temporal (Diseno_Panel_Personal.md §4.8): la
// contraseña temporal llega en claro y solo existe en esta respuesta
interface RespuestaAlta extends RespuestaApi {
  usuario?: { email?: string };
  contrasena_temporal?: string;
}

type RolEquipo = Exclude<UserRole, 'cliente'>;

// Record<UserRole, …>: si se agrega un rol, el compilador exige su etiqueta
const ETIQUETA_ROL: Record<UserRole, string> = {
  cliente: 'Cliente',
  empleado: 'Empleado',
  repartidor: 'Repartidor',
  hornos: 'Hornos',
  decoracion: 'Decoración',
  gerencia: 'Gerencia',
  direccion_general: 'Dirección general',
};

/** Roles del personal, en el orden de los formularios (el alta solo acepta estos) */
const ROLES_EQUIPO: readonly RolEquipo[] = ['empleado', 'repartidor', 'hornos', 'decoracion', 'gerencia', 'direccion_general'];
const ROLES_TODOS: readonly UserRole[] = ['cliente', ...ROLES_EQUIPO];

/** El personal que administra gerencia (contrato Diseno_Panel_Personal.md §3.12 y §4.8) */
const ROLES_OPERATIVOS: readonly RolEquipo[] = ['empleado', 'repartidor', 'hornos', 'decoracion'];

/** Roles que pueden iniciar sesión por voz (ROLES_VOZ de authVozRoutes.js) */
const ROLES_VOZ: readonly RolEquipo[] = ['empleado', 'gerencia', 'direccion_general'];

const esRol = (rol: string): rol is UserRole => Object.prototype.hasOwnProperty.call(ETIQUETA_ROL, rol);

const incluyeRol = (roles: readonly RolEquipo[], rol: string): boolean => roles.some(r => r === rol);

/** El rol llega de la API como texto: uno desconocido se muestra tal cual */
const etiquetaDeRol = (rol: string | null): string => (rol ? (esRol(rol) ? ETIQUETA_ROL[rol] : rol) : '');

const PESTANAS = ['equipo', 'clientes'] as const;
type FiltroEstado = 'todos' | 'activo' | 'inactivo';

interface FormularioAlta {
  nombre: string;
  apellido: string;
  email: string;
  rol: RolEquipo;
  puesto: string;
  telefono: string;
}

const ALTA_VACIA: FormularioAlta = { nombre: '', apellido: '', email: '', rol: 'empleado', puesto: '', telefono: '' };

interface Credencial {
  /** alta: cuenta nueva · restablecida: contraseña temporal de una cuenta existente */
  tipo: 'alta' | 'restablecida';
  nombre: string;
  email: string;
  contrasena: string;
}

interface Toast {
  id: number;
  texto: string;
  tono: 'exito' | 'error';
}

const nombreCompleto = (u: Pick<Usuario, 'nombre' | 'apellido'>): string =>
  decodificarSanitizado([u.nombre, u.apellido].filter(Boolean).join(' '));

const nombreCorto = (u: Pick<Usuario, 'nombre'>): string => decodificarSanitizado(u.nombre);

const fechaCorta = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
const fechaHora = (f: string) =>
  new Date(f).toLocaleString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Lee el JSON de la respuesta; si no lo es (p. ej. un 404 en HTML), null */
async function leerJson<T>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Mensaje para la persona: el del servidor o uno de conexión (fetch falla con TypeError en inglés) */
const textoError = (e: unknown): string =>
  e instanceof Error && !(e instanceof TypeError) && e.message
    ? e.message
    : 'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.';

const CLASE_CAMPO =
  'h-9 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento';
const CLASE_ETIQUETA = 'mb-1 block text-sm font-medium text-stone-700';

const Dato = ({ etiqueta, children, vacio }: { etiqueta: string; children: ReactNode; vacio?: boolean }) => (
  <div className="min-w-0">
    <dt className="text-xs text-stone-500">{etiqueta}</dt>
    <dd className={`mt-0.5 break-words text-sm ${vacio ? 'text-stone-400' : 'text-stone-900'}`}>{children}</dd>
  </div>
);

// Usuarios y roles (contrato §3): pestañas Equipo y Clientes, alta de
// personal con contraseña temporal, puesto y teléfono editables, y cambio de
// rol o de estado (nunca sobre la propia cuenta). La ficha suma «Restablecer
// contraseña» y «Acceso por voz» (Diseno_Panel_Personal.md §3.12).
//
// En /gerencia/personal es «Personal»: solo el equipo operativo (empleado,
// repartidor, hornos y decoración), sin pestañas ni cambio de rol, y con «Mi
// acceso por voz» para la cuenta propia, que la lista no incluye. Los
// permisos salen del rol de la sesión: quien no es dirección siempre ve el
// modo de gerencia.
const GestionUsuariosRoles = () => {
  const { user } = useAuth();
  const area = useAreaPersonal();
  const miId = user?.id ?? null;
  const modoGerencia = area === '/gerencia' || user?.rol !== 'direccion_general';
  const [pestanaUrl, setPestana] = usePestanaUrl(PESTANAS, 'equipo');
  const pestana = modoGerencia ? 'equipo' : pestanaUrl;
  const rolesPersonal = modoGerencia ? ROLES_OPERATIVOS : ROLES_EQUIPO;
  const idPestanas = useId();
  const idPanelCambios = useId();
  const idTituloCambios = useId();
  const idFormAlta = useId();
  const idFormEdicion = useId();
  const idRadiosRol = useId();
  const idTituloContrasena = useId();

  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [cargandoUsuarios, setCargandoUsuarios] = useState(true);
  const [errorUsuarios, setErrorUsuarios] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState('todos');
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>('todos');

  const [vistaCambios, setVistaCambios] = useState(false);
  const [logs, setLogs] = useState<LogAuditoria[]>([]);
  const [cargandoLogs, setCargandoLogs] = useState(false);
  const [errorLogs, setErrorLogs] = useState<string | null>(null);

  const [fichaId, setFichaId] = useState<number | null>(null);
  const [altaAbierta, setAltaAbierta] = useState(false);
  const [formAlta, setFormAlta] = useState<FormularioAlta>(ALTA_VACIA);
  const [errorAlta, setErrorAlta] = useState<string | null>(null);
  const [credencial, setCredencial] = useState<Credencial | null>(null);
  const [estadoCopia, setEstadoCopia] = useState<'nada' | 'copiada' | 'error'>('nada');
  const [edicion, setEdicion] = useState<Usuario | null>(null);
  const [formEdicion, setFormEdicion] = useState({ puesto: '', telefono: '' });
  const [errorEdicion, setErrorEdicion] = useState<string | null>(null);
  const [cambioRol, setCambioRol] = useState<Usuario | null>(null);
  const [nuevoRol, setNuevoRol] = useState<UserRole | null>(null);
  const [cambioEstado, setCambioEstado] = useState<Usuario | null>(null);
  const [restablecer, setRestablecer] = useState<Usuario | null>(null);
  const [miVozAbierta, setMiVozAbierta] = useState(false);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);

  const mostrarToast = useCallback((texto: string, tono: Toast['tono']) => {
    setToast({ id: Date.now(), texto, tono });
  }, []);

  const avisarVoz = useCallback((texto: string) => mostrarToast(texto, 'exito'), [mostrarToast]);

  const fetchUsuarios = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCargandoUsuarios(true);
      setErrorUsuarios(null);
    }
    try {
      const res = await fetch(`${API_URL}/api/usuarios`, { headers: getHeaders() });
      const data = await leerJson<RespuestaUsuarios>(res);
      if (!res.ok || !data?.success || !data.usuarios) throw new Error(data?.message || 'No se pudo cargar la lista de usuarios.');
      setUsuarios(data.usuarios);
      setErrorUsuarios(null);
    } catch (e) {
      // Un refresco silencioso que falla conserva la última lista
      if (!silencioso) setErrorUsuarios(textoError(e));
    } finally {
      if (!silencioso) setCargandoUsuarios(false);
    }
  }, []);

  const fetchLogs = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCargandoLogs(true);
      setErrorLogs(null);
    }
    try {
      // Solo los movimientos sobre cuentas de usuario
      const res = await fetch(`${API_URL}/api/reportes/auditoria?entidad=usuario`, { headers: getHeaders() });
      const data = await leerJson<RespuestaLogs>(res);
      if (!res.ok || !data?.success) throw new Error(data?.message || 'No se pudo cargar el historial de cambios.');
      setLogs((data.auditoria ?? []).map(l => ({ ...l, detalles: detallesLegibles(l.detalles) })));
      setErrorLogs(null);
    } catch (e) {
      if (!silencioso) setErrorLogs(textoError(e));
    } finally {
      if (!silencioso) setCargandoLogs(false);
    }
  }, []);

  useEffect(() => {
    fetchUsuarios();
  }, [fetchUsuarios]);

  useEffect(() => {
    if (vistaCambios) fetchLogs();
  }, [vistaCambios, fetchLogs]);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(() => {
    fetchUsuarios(true);
    if (vistaCambios) fetchLogs(true);
  }, 30000);

  // Gerencia solo ve (y administra) al personal operativo
  const equipo = useMemo(
    () => usuarios.filter(u => (modoGerencia ? incluyeRol(ROLES_OPERATIVOS, u.rol) : u.rol !== 'cliente')),
    [usuarios, modoGerencia],
  );
  const clientes = useMemo(() => (modoGerencia ? [] : usuarios.filter(u => u.rol === 'cliente')), [usuarios, modoGerencia]);

  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return (pestana === 'equipo' ? equipo : clientes).filter(u => {
      const coincideTexto = !texto
        || nombreCompleto(u).toLowerCase().includes(texto)
        || u.email.toLowerCase().includes(texto);
      const coincideRol = pestana !== 'equipo' || filtroRol === 'todos' || u.rol === filtroRol;
      const coincideEstado = filtroEstado === 'todos' || (filtroEstado === 'activo') === u.activo;
      return coincideTexto && coincideRol && coincideEstado;
    });
  }, [pestana, equipo, clientes, busqueda, filtroRol, filtroEstado]);

  const hayFiltros = busqueda.trim() !== '' || filtroEstado !== 'todos' || (pestana === 'equipo' && filtroRol !== 'todos');
  const ficha = fichaId !== null ? usuarios.find(u => u.id === fichaId) ?? null : null;

  // ── Alta de personal ──
  const abrirAlta = () => {
    setFormAlta(ALTA_VACIA);
    setErrorAlta(null);
    setAltaAbierta(true);
  };

  const enviarAlta = async (e: FormEvent) => {
    e.preventDefault();
    const nombre = formAlta.nombre.trim();
    const apellido = formAlta.apellido.trim();
    const email = formAlta.email.trim();
    const puesto = formAlta.puesto.trim();
    const telefono = formAlta.telefono.replace(/\D/g, '');
    if (nombre.length < 2 || apellido.length < 2) {
      setErrorAlta('Escribe el nombre y el apellido.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrorAlta('Escribe un correo válido.');
      return;
    }
    if (telefono && telefono.length !== 10) {
      setErrorAlta('El teléfono debe tener 10 dígitos (o déjalo vacío).');
      return;
    }
    setGuardando(true);
    setErrorAlta(null);
    try {
      const res = await fetch(`${API_URL}/api/usuarios`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          nombre,
          apellido,
          email,
          rol: formAlta.rol,
          puesto: puesto || undefined,
          telefono: telefono || undefined,
        }),
      });
      const data = await leerJson<RespuestaAlta>(res);
      if (!res.ok || !data?.success) throw new Error(data?.message || 'No se pudo dar de alta a la persona.');
      setAltaAbierta(false);
      setPestana('equipo');
      fetchUsuarios(true);
      if (data.contrasena_temporal) {
        setEstadoCopia('nada');
        setCredencial({ tipo: 'alta', nombre: `${nombre} ${apellido}`, email: data.usuario?.email ?? email, contrasena: data.contrasena_temporal });
      } else {
        mostrarToast(`${nombre} ya está en el equipo, pero el servidor no devolvió la contraseña temporal.`, 'error');
      }
    } catch (err) {
      setErrorAlta(textoError(err));
    } finally {
      setGuardando(false);
    }
  };

  const copiarContrasena = async () => {
    if (!credencial) return;
    try {
      await navigator.clipboard.writeText(credencial.contrasena);
      setEstadoCopia('copiada');
    } catch {
      setEstadoCopia('error');
    }
  };

  // ── Acciones desde la ficha (la ficha se cierra y se abre el diálogo) ──
  const abrirEdicion = (u: Usuario) => {
    setFichaId(null);
    setFormEdicion({ puesto: u.puesto ? decodificarSanitizado(u.puesto) : '', telefono: telefonoEditable(u.telefono) });
    setErrorEdicion(null);
    setEdicion(u);
  };

  const abrirCambioRol = (u: Usuario) => {
    setFichaId(null);
    setNuevoRol(esRol(u.rol) ? u.rol : null);
    setErrorAccion(null);
    setCambioRol(u);
  };

  const abrirCambioEstado = (u: Usuario) => {
    setFichaId(null);
    setErrorAccion(null);
    setCambioEstado(u);
  };

  const abrirRestablecer = (u: Usuario) => {
    setFichaId(null);
    setErrorAccion(null);
    setRestablecer(u);
  };

  // Contraseña temporal nueva (contrato Diseno_Panel_Personal.md §4.8): la
  // anterior deja de servir y la nueva se muestra una sola vez, en el mismo
  // panel de credencial del alta
  const confirmarRestablecer = async () => {
    if (!restablecer) return;
    setGuardando(true);
    setErrorAccion(null);
    try {
      const res = await fetch(`${API_URL}/api/usuarios/${restablecer.id}/contrasena-temporal`, {
        method: 'POST',
        headers: getHeaders(),
      });
      const data = await leerJson<RespuestaAlta>(res);
      if (!res.ok || !data?.success) throw new Error(data?.message || 'No se pudo restablecer la contraseña.');
      setRestablecer(null);
      if (vistaCambios) fetchLogs(true);
      if (data.contrasena_temporal) {
        setEstadoCopia('nada');
        setCredencial({
          tipo: 'restablecida',
          nombre: nombreCompleto(restablecer),
          email: data.usuario?.email ?? restablecer.email,
          contrasena: data.contrasena_temporal,
        });
      } else {
        mostrarToast(`Se restableció la contraseña de ${nombreCorto(restablecer)}, pero el servidor no devolvió la temporal.`, 'error');
      }
    } catch (err) {
      setErrorAccion(textoError(err));
    } finally {
      setGuardando(false);
    }
  };

  const enviarEdicion = async (e: FormEvent) => {
    e.preventDefault();
    if (!edicion) return;
    const puesto = formEdicion.puesto.trim();
    const telefono = formEdicion.telefono.replace(/\D/g, '');
    if (telefono && telefono.length !== 10) {
      setErrorEdicion('El teléfono debe tener 10 dígitos (o déjalo vacío).');
      return;
    }
    setGuardando(true);
    setErrorEdicion(null);
    try {
      const res = await fetch(`${API_URL}/api/usuarios/${edicion.id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ puesto: puesto || null, telefono: telefono || null }),
      });
      const data = await leerJson<RespuestaApi>(res);
      if (!res.ok || !data?.success) throw new Error(data?.message || 'No se pudieron guardar el puesto y el teléfono.');
      mostrarToast(`Se guardaron los datos de ${nombreCorto(edicion)}.`, 'exito');
      setEdicion(null);
      fetchUsuarios(true);
    } catch (err) {
      setErrorEdicion(textoError(err));
    } finally {
      setGuardando(false);
    }
  };

  const confirmarRol = async () => {
    if (!cambioRol || !nuevoRol || nuevoRol === cambioRol.rol) return;
    setGuardando(true);
    setErrorAccion(null);
    try {
      const res = await fetch(`${API_URL}/api/usuarios/${cambioRol.id}/rol`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ rol: nuevoRol }),
      });
      const data = await leerJson<RespuestaApi>(res);
      if (!res.ok || !data?.success) throw new Error(data?.message || 'No se pudo cambiar el rol.');
      setUsuarios(p => p.map(u => (u.id === cambioRol.id ? { ...u, rol: nuevoRol } : u)));
      mostrarToast(`${nombreCorto(cambioRol)} ahora tiene el rol ${ETIQUETA_ROL[nuevoRol]}.`, 'exito');
      setCambioRol(null);
    } catch (err) {
      setErrorAccion(textoError(err));
    } finally {
      setGuardando(false);
    }
  };

  const confirmarEstado = async () => {
    if (!cambioEstado) return;
    const activo = !cambioEstado.activo;
    setGuardando(true);
    setErrorAccion(null);
    try {
      const res = await fetch(`${API_URL}/api/usuarios/${cambioEstado.id}/estado`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ activo }),
      });
      const data = await leerJson<RespuestaApi>(res);
      if (!res.ok || !data?.success) throw new Error(data?.message || 'No se pudo cambiar el estado de la cuenta.');
      setUsuarios(p => p.map(u => (u.id === cambioEstado.id ? { ...u, activo } : u)));
      mostrarToast(`${activo ? 'Se reactivó' : 'Se desactivó'} la cuenta de ${nombreCorto(cambioEstado)}.`, 'exito');
      setCambioEstado(null);
    } catch (err) {
      setErrorAccion(textoError(err));
    } finally {
      setGuardando(false);
    }
  };

  const celdaPersona = (u: Usuario) => (
    <td className={clasesTabla.td}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setFichaId(u.id); }}
          className="rounded text-left font-medium text-stone-900 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-acento/40"
        >
          {nombreCompleto(u)}
        </button>
        {u.id === miId && <Insignia>Tú</Insignia>}
      </div>
      <p className="break-all text-stone-500">{u.email}</p>
      {pestana === 'equipo' && <p className="text-stone-500 sm:hidden">{etiquetaDeRol(u.rol)}</p>}
    </td>
  );

  const vacio = (texto: string) => <span className="text-stone-400">{texto}</span>;

  const tabla = (
    <div className={clasesTabla.contenedor}>
      {cargandoUsuarios ? (
        <p role="status" className="px-6 py-12 text-center text-sm text-stone-500">Cargando usuarios…</p>
      ) : filtrados.length === 0 ? (
        <EstadoVacio
          icono={Users}
          titulo={hayFiltros ? 'Nadie coincide con la búsqueda' : pestana === 'equipo' ? 'Aún no hay personal' : 'Aún no hay clientes'}
          descripcion={hayFiltros ? 'Prueba con otro nombre o quita los filtros.' : pestana === 'equipo' ? 'Agrega a la primera persona de tu equipo.' : undefined}
          accion={!hayFiltros && pestana === 'equipo' ? <Boton icono={UserPlus} onClick={abrirAlta}>Agregar persona</Boton> : undefined}
        />
      ) : (
        <table className={clasesTabla.tabla}>
          <thead className={clasesTabla.cabecera}>
            {pestana === 'equipo' ? (
              <tr>
                <th scope="col" className={clasesTabla.th}>Persona</th>
                <th scope="col" className={`${clasesTabla.th} hidden sm:table-cell`}>Rol</th>
                <th scope="col" className={`${clasesTabla.th} hidden md:table-cell`}>Puesto</th>
                <th scope="col" className={`${clasesTabla.th} hidden lg:table-cell`}>Teléfono</th>
                <th scope="col" className={`${clasesTabla.th} hidden xl:table-cell`}>Último acceso</th>
                <th scope="col" className={clasesTabla.th}>Estado</th>
              </tr>
            ) : (
              <tr>
                <th scope="col" className={clasesTabla.th}>Cliente</th>
                <th scope="col" className={`${clasesTabla.th} hidden sm:table-cell`}>Teléfono</th>
                <th scope="col" className={`${clasesTabla.th} hidden md:table-cell`}>Cuenta creada</th>
                <th scope="col" className={`${clasesTabla.th} hidden lg:table-cell`}>Último acceso</th>
                <th scope="col" className={clasesTabla.th}>Estado</th>
              </tr>
            )}
          </thead>
          <tbody className={clasesTabla.cuerpo}>
            {filtrados.map(u => {
              const telefono = telefonoLegible(u.telefono);
              return (
                <tr key={u.id} className={`${clasesTabla.fila} cursor-pointer`} onClick={() => setFichaId(u.id)}>
                  {celdaPersona(u)}
                  {pestana === 'equipo' ? (
                    <>
                      <td className={`${clasesTabla.td} hidden sm:table-cell`}>{etiquetaDeRol(u.rol)}</td>
                      <td className={`${clasesTabla.td} hidden md:table-cell`}>
                        {u.puesto ? decodificarSanitizado(u.puesto) : vacio('Sin puesto')}
                      </td>
                      <td className={`${clasesTabla.td} hidden whitespace-nowrap tabular-nums lg:table-cell`}>{telefono ?? vacio('Sin teléfono')}</td>
                      <td className={`${clasesTabla.td} hidden whitespace-nowrap xl:table-cell`}>
                        {u.ultimo_acceso ? fechaHora(u.ultimo_acceso) : vacio('Nunca')}
                      </td>
                    </>
                  ) : (
                    <>
                      <td className={`${clasesTabla.td} hidden whitespace-nowrap tabular-nums sm:table-cell`}>{telefono ?? vacio('Sin teléfono')}</td>
                      <td className={`${clasesTabla.td} hidden whitespace-nowrap md:table-cell`}>{fechaCorta(u.created_at)}</td>
                      <td className={`${clasesTabla.td} hidden whitespace-nowrap lg:table-cell`}>
                        {u.ultimo_acceso ? fechaHora(u.ultimo_acceso) : vacio('Nunca')}
                      </td>
                    </>
                  )}
                  <td className={clasesTabla.td}>
                    <Insignia tono={u.activo ? 'positivo' : 'neutro'}>{u.activo ? 'Activa' : 'Inactiva'}</Insignia>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );

  const fichaEsPropia = ficha !== null && ficha.id === miId;

  // Restablecer contraseña: personal (no clientes) y nunca la propia;
  // gerencia, solo del personal operativo
  const puedeRestablecer = (u: Usuario): boolean =>
    u.rol !== 'cliente' && u.id !== miId && (!modoGerencia || incluyeRol(ROLES_OPERATIVOS, u.rol));

  // Acceso por voz: gerencia, solo de empleados (el suyo, en «Mi acceso por
  // voz»); dirección, de empleado, gerencia y dirección, incluida la propia
  const muestraVoz = (u: Usuario): boolean => incluyeRol(modoGerencia ? ['empleado'] : ROLES_VOZ, u.rol);

  const filtrosYTabla = (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:w-72">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" aria-hidden="true" />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre o correo"
            aria-label="Buscar por nombre o correo"
            className={`${CLASE_CAMPO} pl-9`}
          />
        </div>
        {pestana === 'equipo' && (
          <select
            value={filtroRol}
            onChange={(e) => setFiltroRol(e.target.value)}
            aria-label="Filtrar por rol"
            className={`${CLASE_CAMPO} sm:w-48`}
          >
            <option value="todos">Todos los roles</option>
            {rolesPersonal.map(rol => <option key={rol} value={rol}>{ETIQUETA_ROL[rol]}</option>)}
          </select>
        )}
        <select
          value={filtroEstado}
          onChange={(e) => {
            const valor = e.target.value;
            setFiltroEstado(valor === 'activo' || valor === 'inactivo' ? valor : 'todos');
          }}
          aria-label="Filtrar por estado"
          className={`${CLASE_CAMPO} sm:w-44`}
        >
          <option value="todos">Activas e inactivas</option>
          <option value="activo">Solo activas</option>
          <option value="inactivo">Solo inactivas</option>
        </select>
      </div>

      {errorUsuarios ? (
        <Aviso
          tono="error"
          titulo={modoGerencia ? 'No pudimos cargar al personal' : 'No pudimos cargar los usuarios'}
          accion={<Boton variante="secundario" icono={RefreshCw} onClick={() => fetchUsuarios()}>Reintentar</Boton>}
        >
          {errorUsuarios}
        </Aviso>
      ) : tabla}
    </>
  );

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo={modoGerencia ? 'Personal' : 'Usuarios y roles'}
        subtitulo={modoGerencia ? 'Tu equipo de mostrador, reparto y producción.' : 'Tu equipo de trabajo y las cuentas de clientes.'}
        acciones={
          <>
            <Boton
              variante="secundario"
              icono={History}
              onClick={() => setVistaCambios(v => !v)}
              aria-expanded={vistaCambios}
              aria-controls={vistaCambios ? idPanelCambios : undefined}
            >
              Historial de cambios
            </Boton>
            {modoGerencia && miId !== null && (
              <Boton variante="secundario" icono={Mic} onClick={() => setMiVozAbierta(true)}>Mi acceso por voz</Boton>
            )}
            <Boton icono={UserPlus} onClick={abrirAlta}>Agregar persona</Boton>
          </>
        }
      />

      {vistaCambios && (
        <section id={idPanelCambios} aria-labelledby={idTituloCambios} className="tarjeta-admin">
          <div className="border-b border-stone-200 px-5 py-4">
            <h2 id={idTituloCambios} className="text-[15px] font-semibold text-stone-900">Historial de cambios en cuentas</h2>
            <p className="mt-0.5 text-sm text-stone-500">Lo que se ha cambiado en las cuentas de usuario y quién lo hizo.</p>
          </div>
          {cargandoLogs ? (
            <p role="status" className="px-5 py-8 text-center text-sm text-stone-500">Cargando el historial…</p>
          ) : errorLogs ? (
            <div className="p-5">
              <Aviso
                tono="error"
                accion={<Boton variante="secundario" icono={RefreshCw} onClick={() => fetchLogs()}>Reintentar</Boton>}
              >
                {errorLogs}
              </Aviso>
            </div>
          ) : logs.length === 0 ? (
            <EstadoVacio titulo="Sin cambios registrados" descripcion="Aquí aparecerá cada cambio de rol, de estado o de datos." />
          ) : (
            // Enfocable para recorrerla con el teclado (tiene su propio scroll)
            <ul
              tabIndex={0}
              aria-labelledby={idTituloCambios}
              className="max-h-80 divide-y divide-stone-100 overflow-y-auto rounded-b-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-acento/40"
            >
              {logs.map(l => {
                const rolActor = etiquetaDeRol(l.usuario_rol);
                return (
                  <li key={l.id} className="px-5 py-3">
                    <p className="break-words text-sm text-stone-700">
                      <span className="font-medium text-stone-900">{nombreActor(l.usuario_nombre, l.usuario_apellido)}</span>
                      {rolActor && <span className="text-stone-500"> ({rolActor})</span>}
                      {' · '}{l.accion}
                    </p>
                    {l.detalles && <p className="mt-0.5 break-words text-sm text-stone-500">{l.detalles}</p>}
                    <p className="mt-0.5 text-xs text-stone-500">{fechaHora(l.created_at)}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {modoGerencia ? (
        <div className="space-y-4">{filtrosYTabla}</div>
      ) : (
        <div className="space-y-4">
          <Pestanas
            pestanas={[
              { valor: 'equipo', etiqueta: 'Equipo', contador: cargandoUsuarios ? undefined : equipo.length },
              { valor: 'clientes', etiqueta: 'Clientes', contador: cargandoUsuarios ? undefined : clientes.length },
            ]}
            valor={pestana}
            alCambiar={setPestana}
            etiqueta="Tipo de cuenta"
            idBase={idPestanas}
          />

          <PanelPestana idBase={idPestanas} valor={pestana} className="space-y-4">
            {filtrosYTabla}
          </PanelPestana>
        </div>
      )}

      {/* Ficha de la persona: datos y acciones */}
      <Dialogo
        abierto={ficha !== null}
        alCerrar={() => setFichaId(null)}
        titulo={ficha ? nombreCompleto(ficha) : ''}
        descripcion={ficha?.email}
        pie={ficha && (
          <>
            {!fichaEsPropia && (
              <Boton variante="secundario" onClick={() => abrirCambioEstado(ficha)}>
                {ficha.activo ? 'Desactivar cuenta' : 'Reactivar cuenta'}
              </Boton>
            )}
            {!fichaEsPropia && !modoGerencia && (
              <Boton variante="secundario" onClick={() => abrirCambioRol(ficha)}>Cambiar rol</Boton>
            )}
            {ficha.rol !== 'cliente' && (
              <Boton onClick={() => abrirEdicion(ficha)}>Editar puesto y teléfono</Boton>
            )}
          </>
        )}
      >
        {ficha && (
          <div className="space-y-5">
            <div className="space-y-4">
              <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                <Dato etiqueta="Rol">{etiquetaDeRol(ficha.rol)}</Dato>
                <Dato etiqueta="Estado">{ficha.activo ? 'Activa' : 'Inactiva'}</Dato>
                {ficha.rol !== 'cliente' && (
                  <Dato etiqueta="Puesto" vacio={!ficha.puesto}>{ficha.puesto ? decodificarSanitizado(ficha.puesto) : 'Sin puesto'}</Dato>
                )}
                <Dato etiqueta="Teléfono" vacio={!telefonoLegible(ficha.telefono)}>{telefonoLegible(ficha.telefono) ?? 'Sin teléfono'}</Dato>
                <Dato etiqueta="Cuenta creada">{fechaCorta(ficha.created_at)}</Dato>
                <Dato etiqueta="Último acceso" vacio={!ficha.ultimo_acceso}>{ficha.ultimo_acceso ? fechaHora(ficha.ultimo_acceso) : 'Nunca'}</Dato>
              </dl>
              {fichaEsPropia && (
                <p className="text-sm text-stone-500">Es tu cuenta: tu rol y tu estado no se cambian desde aquí.</p>
              )}
            </div>

            {puedeRestablecer(ficha) && (
              <section aria-labelledby={idTituloContrasena} className="space-y-3 border-t border-stone-200 pt-4">
                <h3 id={idTituloContrasena} className="text-sm font-semibold text-stone-900">Contraseña</h3>
                {ficha.activo ? (
                  <>
                    <p className="text-sm text-stone-500">Si la olvidó, genera una temporal para que vuelva a entrar.</p>
                    <Boton variante="secundario" icono={KeyRound} onClick={() => abrirRestablecer(ficha)}>
                      Restablecer contraseña
                    </Boton>
                  </>
                ) : (
                  <p className="text-sm text-stone-500">Reactiva la cuenta para restablecer su contraseña.</p>
                )}
              </section>
            )}

            {muestraVoz(ficha) && (
              <div className="border-t border-stone-200 pt-4">
                {ficha.activo ? (
                  <AccesoVoz key={ficha.id} usuarioId={ficha.id} propia={fichaEsPropia} alAvisar={avisarVoz} />
                ) : (
                  <section className="space-y-1">
                    <h3 className="text-sm font-semibold text-stone-900">Acceso por voz (Alexa)</h3>
                    <p className="text-sm text-stone-500">Reactiva la cuenta para administrar su acceso por voz.</p>
                  </section>
                )}
              </div>
            )}
          </div>
        )}
      </Dialogo>

      {/* Mi acceso por voz (gerencia): la cuenta propia no está en la lista */}
      <Dialogo
        abierto={miVozAbierta && miId !== null}
        alCerrar={() => setMiVozAbierta(false)}
        titulo="Mi acceso por voz"
        descripcion="Tu código de empleado y tu PIN para iniciar sesión por voz en Alexa."
        pie={<Boton variante="secundario" onClick={() => setMiVozAbierta(false)}>Cerrar</Boton>}
      >
        {miVozAbierta && miId !== null && (
          <AccesoVoz usuarioId={miId} propia conTitulo={false} alAvisar={avisarVoz} />
        )}
      </Dialogo>

      {/* Alta de personal (contrato §4.4) */}
      <Dialogo
        abierto={altaAbierta}
        alCerrar={() => setAltaAbierta(false)}
        titulo="Agregar persona al equipo"
        descripcion="Se crea la cuenta activa con una contraseña temporal que verás una sola vez."
        bloqueado={guardando}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setAltaAbierta(false)} disabled={guardando}>Cancelar</Boton>
            <Boton type="submit" form={idFormAlta} cargando={guardando}>Agregar al equipo</Boton>
          </>
        }
      >
        <form id={idFormAlta} onSubmit={enviarAlta} noValidate className="space-y-4">
          {errorAlta && <Aviso tono="error">{errorAlta}</Aviso>}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${idFormAlta}-nombre`} className={CLASE_ETIQUETA}>Nombre</label>
              <input
                id={`${idFormAlta}-nombre`}
                type="text"
                maxLength={50}
                autoComplete="off"
                value={formAlta.nombre}
                onChange={(e) => setFormAlta(f => ({ ...f, nombre: e.target.value }))}
                className={CLASE_CAMPO}
              />
            </div>
            <div>
              <label htmlFor={`${idFormAlta}-apellido`} className={CLASE_ETIQUETA}>Apellido</label>
              <input
                id={`${idFormAlta}-apellido`}
                type="text"
                maxLength={50}
                autoComplete="off"
                value={formAlta.apellido}
                onChange={(e) => setFormAlta(f => ({ ...f, apellido: e.target.value }))}
                className={CLASE_CAMPO}
              />
            </div>
          </div>
          <div>
            <label htmlFor={`${idFormAlta}-email`} className={CLASE_ETIQUETA}>Correo</label>
            <input
              id={`${idFormAlta}-email`}
              type="email"
              maxLength={120}
              autoComplete="off"
              value={formAlta.email}
              onChange={(e) => setFormAlta(f => ({ ...f, email: e.target.value }))}
              className={CLASE_CAMPO}
            />
            <p className="mt-1 text-xs text-stone-500">Con este correo iniciará sesión.</p>
          </div>
          <div>
            <label htmlFor={`${idFormAlta}-rol`} className={CLASE_ETIQUETA}>Rol</label>
            <select
              id={`${idFormAlta}-rol`}
              value={formAlta.rol}
              onChange={(e) => {
                const elegido = rolesPersonal.find(r => r === e.target.value);
                if (elegido) setFormAlta(f => ({ ...f, rol: elegido }));
              }}
              className={CLASE_CAMPO}
            >
              {rolesPersonal.map(rol => <option key={rol} value={rol}>{ETIQUETA_ROL[rol]}</option>)}
            </select>
            {formAlta.rol === 'direccion_general' && (
              <Aviso tono="aviso" className="mt-2">Tendrá acceso completo al panel de dirección, igual que tú.</Aviso>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${idFormAlta}-puesto`} className={CLASE_ETIQUETA}>
                Puesto <span className="font-normal text-stone-500">(opcional)</span>
              </label>
              <input
                id={`${idFormAlta}-puesto`}
                type="text"
                maxLength={100}
                placeholder="Ej. Repostera"
                value={formAlta.puesto}
                onChange={(e) => setFormAlta(f => ({ ...f, puesto: e.target.value }))}
                className={CLASE_CAMPO}
              />
            </div>
            <div>
              <label htmlFor={`${idFormAlta}-telefono`} className={CLASE_ETIQUETA}>
                Teléfono <span className="font-normal text-stone-500">(opcional)</span>
              </label>
              <input
                id={`${idFormAlta}-telefono`}
                type="tel"
                inputMode="numeric"
                maxLength={14}
                placeholder="10 dígitos"
                value={formAlta.telefono}
                onChange={(e) => setFormAlta(f => ({ ...f, telefono: e.target.value }))}
                className={CLASE_CAMPO}
              />
            </div>
          </div>
        </form>
      </Dialogo>

      {/* Contraseña temporal (alta o restablecida): se muestra una sola vez y solo se cierra con "Listo" */}
      <Dialogo
        abierto={credencial !== null}
        alCerrar={() => setCredencial(null)}
        titulo={credencial?.tipo === 'restablecida' ? 'Contraseña restablecida' : 'Cuenta creada'}
        descripcion={
          credencial
            ? credencial.tipo === 'restablecida'
              ? `Comparte la nueva contraseña con ${credencial.nombre}. Solo se muestra esta vez.`
              : `Comparte estos datos con ${credencial.nombre}. La contraseña temporal solo se muestra esta vez.`
            : undefined
        }
        bloqueado
        pie={<Boton onClick={() => setCredencial(null)}>Listo, ya la guardé</Boton>}
      >
        {credencial && (
          <div className="space-y-4">
            <dl className="space-y-3">
              <Dato etiqueta="Correo para iniciar sesión">{credencial.email}</Dato>
              <div>
                <dt className="text-xs text-stone-500">Contraseña temporal</dt>
                <dd className="mt-1 flex flex-wrap items-center gap-3">
                  <span className="select-all rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 font-mono text-base tracking-wide text-stone-900">
                    {credencial.contrasena}
                  </span>
                  <Boton variante="secundario" icono={estadoCopia === 'copiada' ? Check : Copy} onClick={copiarContrasena}>
                    {estadoCopia === 'copiada' ? 'Copiada' : 'Copiar'}
                  </Boton>
                </dd>
              </div>
            </dl>
            {estadoCopia === 'error' && (
              <Aviso tono="aviso">No se pudo copiar automáticamente: selecciónala y cópiala a mano.</Aviso>
            )}
            <p className="text-sm text-stone-500">
              {credencial.tipo === 'restablecida'
                ? 'Su contraseña anterior ya no sirve. Si quiere otra, puede cambiarla con “¿Olvidaste tu contraseña?” al iniciar sesión.'
                : 'Con su correo y esta contraseña ya puede iniciar sesión. Si la pierde, puede usar «¿Olvidaste tu contraseña?» en el inicio de sesión.'}
            </p>
          </div>
        )}
      </Dialogo>

      {/* Editar puesto y teléfono */}
      <Dialogo
        abierto={edicion !== null}
        alCerrar={() => setEdicion(null)}
        titulo="Editar puesto y teléfono"
        descripcion={edicion ? nombreCompleto(edicion) : undefined}
        tamano="sm"
        bloqueado={guardando}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setEdicion(null)} disabled={guardando}>Cancelar</Boton>
            <Boton type="submit" form={idFormEdicion} cargando={guardando}>Guardar</Boton>
          </>
        }
      >
        <form id={idFormEdicion} onSubmit={enviarEdicion} noValidate className="space-y-4">
          {errorEdicion && <Aviso tono="error">{errorEdicion}</Aviso>}
          <div>
            <label htmlFor={`${idFormEdicion}-puesto`} className={CLASE_ETIQUETA}>Puesto</label>
            <input
              id={`${idFormEdicion}-puesto`}
              type="text"
              maxLength={100}
              placeholder="Ej. Repostera"
              value={formEdicion.puesto}
              onChange={(e) => setFormEdicion(f => ({ ...f, puesto: e.target.value }))}
              className={CLASE_CAMPO}
            />
          </div>
          <div>
            <label htmlFor={`${idFormEdicion}-telefono`} className={CLASE_ETIQUETA}>Teléfono</label>
            <input
              id={`${idFormEdicion}-telefono`}
              type="tel"
              inputMode="numeric"
              maxLength={14}
              placeholder="10 dígitos"
              value={formEdicion.telefono}
              onChange={(e) => setFormEdicion(f => ({ ...f, telefono: e.target.value }))}
              className={CLASE_CAMPO}
            />
            <p className="mt-1 text-xs text-stone-500">Déjalo vacío si no tiene teléfono.</p>
          </div>
        </form>
      </Dialogo>

      {/* Cambiar rol (nunca la propia cuenta) */}
      <Dialogo
        abierto={cambioRol !== null}
        alCerrar={() => setCambioRol(null)}
        titulo="Cambiar rol"
        descripcion={cambioRol ? `Elige el nuevo rol de ${nombreCompleto(cambioRol)}.` : undefined}
        tamano="sm"
        bloqueado={guardando}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setCambioRol(null)} disabled={guardando}>Cancelar</Boton>
            <Boton onClick={confirmarRol} cargando={guardando} disabled={!nuevoRol || nuevoRol === cambioRol?.rol}>
              Guardar
            </Boton>
          </>
        }
      >
        {cambioRol && (
          <div className="space-y-4">
            <fieldset>
              <legend className="sr-only">Nuevo rol</legend>
              <div className="space-y-2">
                {ROLES_TODOS.map(rol => (
                  <label
                    key={rol}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                      nuevoRol === rol ? 'border-acento bg-acento/5 text-stone-900' : 'border-stone-200 text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name={idRadiosRol}
                      value={rol}
                      checked={nuevoRol === rol}
                      onChange={() => setNuevoRol(rol)}
                      disabled={guardando}
                      className="h-4 w-4 accent-acento"
                    />
                    {ETIQUETA_ROL[rol]}
                    {cambioRol.rol === rol && <span className="ml-auto text-xs text-stone-500">Rol actual</span>}
                  </label>
                ))}
              </div>
            </fieldset>
            {nuevoRol === 'direccion_general' && cambioRol.rol !== 'direccion_general' && (
              <Aviso tono="aviso">Tendrá acceso completo al panel de dirección, igual que tú.</Aviso>
            )}
            {nuevoRol === 'cliente' && cambioRol.rol !== 'cliente' && (
              <Aviso tono="aviso">Perderá el acceso al panel y solo podrá comprar como cliente.</Aviso>
            )}
            {errorAccion && <Aviso tono="error">{errorAccion}</Aviso>}
          </div>
        )}
      </Dialogo>

      {/* Activar o desactivar (nunca la propia cuenta) */}
      <Dialogo
        abierto={cambioEstado !== null}
        alCerrar={() => setCambioEstado(null)}
        titulo={cambioEstado?.activo ? 'Desactivar cuenta' : 'Reactivar cuenta'}
        tamano="sm"
        bloqueado={guardando}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setCambioEstado(null)} disabled={guardando}>Cancelar</Boton>
            <Boton variante={cambioEstado?.activo ? 'peligro' : 'principal'} onClick={confirmarEstado} cargando={guardando}>
              {cambioEstado?.activo ? 'Desactivar' : 'Reactivar'}
            </Boton>
          </>
        }
      >
        {cambioEstado && (
          <div className="space-y-4">
            {cambioEstado.activo ? (
              // Es verdad: el inicio de sesión rechaza la cuenta, pero varias
              // pantallas solo revisan el token (Diseno_Panel_Personal.md §3.12)
              <>
                <p>
                  {nombreCompleto(cambioEstado)} ya no podrá iniciar sesión. Si ahora tiene la sesión abierta, algunas
                  pantallas le seguirán funcionando hasta que expire (máximo 7 días).
                </p>
                <p className="text-stone-500">Puedes reactivar su cuenta cuando quieras.</p>
              </>
            ) : (
              <p>{nombreCompleto(cambioEstado)} podrá volver a iniciar sesión.</p>
            )}
            {errorAccion && <Aviso tono="error">{errorAccion}</Aviso>}
          </div>
        )}
      </Dialogo>

      {/* Restablecer contraseña (nunca la propia; gerencia, solo del personal operativo) */}
      <Dialogo
        abierto={restablecer !== null}
        alCerrar={() => setRestablecer(null)}
        titulo="Restablecer contraseña"
        descripcion={restablecer ? nombreCompleto(restablecer) : undefined}
        tamano="sm"
        bloqueado={guardando}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setRestablecer(null)} disabled={guardando}>Cancelar</Boton>
            <Boton onClick={confirmarRestablecer} cargando={guardando}>Restablecer</Boton>
          </>
        }
      >
        {restablecer && (
          <div className="space-y-4">
            <p>
              Se generará una contraseña temporal y la anterior dejará de servir; las sesiones abiertas siguen hasta que
              expiren.
            </p>
            {errorAccion && <Aviso tono="error">{errorAccion}</Aviso>}
          </div>
        )}
      </Dialogo>

      {toast && (
        <Aviso key={toast.id} tono={toast.tono} flotante autoCerrarMs={4000} alCerrar={() => setToast(null)}>
          {toast.texto}
        </Aviso>
      )}
    </div>
  );
};

export default GestionUsuariosRoles;
