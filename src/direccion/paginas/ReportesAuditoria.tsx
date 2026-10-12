import React, { useState, useCallback, useEffect, useId, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BarChart3, Download, DollarSign, Users, Star,
  ArrowUpRight, Target, Shield, Clock, Loader2,
  AlertTriangle, CircleAlert, History, RefreshCw, SearchX
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { paletaGraficas } from '../../utils/paletaGraficas';
import { detallesLegibles, estiloEntidad, etiquetaEntidad, etiquetaRol, nombreActor } from '../../utils/etiquetasAuditoria';

type VistaActiva = 'reportes' | 'auditoria';
type Periodo = 'trimestre' | 'semestre' | 'anual';

interface Pedido {
  total: number;
  estado: string;
  created_at: string;
  cliente_email: string;
}

interface Reembolso {
  monto: number;
  estado: string;
  created_at: string;
}

interface KPIs {
  ingresosNetos: number;
  cambio: number;
  clientesTotal: number;
  cliCambio: number;
  tasaRetencion: number;
  retCambio: number;
  clv: number;
  clvCambio: number;
}

interface IngresoMensual {
  label: string;
  valor: number;
}

interface Rentabilidad {
  ingresosBrutos: number;
  reembolsos: number;
  comisiones: number;
  neto: number;
  margen: number;
}

interface ReporteData {
  kpis: KPIs;
  ingresosMensuales: IngresoMensual[];
  rentabilidad: Rentabilidad;
}

// ── Bitácora: GET /api/reportes/auditoria (Diseno_Bitacora.md §4) ──

interface FilaAuditoria {
  id: number;
  usuario_id: number | null;
  accion: string;
  entidad: string | null;
  entidad_id: number | null;
  detalles: string | null;
  ip: string | null;
  created_at: string;
  usuario_nombre: string | null;
  usuario_apellido: string | null;
  usuario_rol: string | null;
}

interface PersonaAuditoria {
  id: number;
  nombre: string;
  apellido: string | null;
  rol: string;
}

/** Respuesta tal como llega (detalles se normaliza a texto al recibirla) */
interface RespuestaAuditoria {
  success: boolean;
  message?: string;
  auditoria?: (Omit<FilaAuditoria, 'detalles'> & { detalles: unknown })[];
  hay_mas?: boolean;
  siguiente_antes_de_id?: number | null;
  entidades?: unknown[];
  personas?: PersonaAuditoria[];
}

interface PaginaAuditoria {
  filas: FilaAuditoria[];
  hayMas: boolean;
  siguiente: number | null;
  entidades: string[];
  personas: PersonaAuditoria[];
}

interface FiltrosAuditoria {
  /** Clave de la entidad ('' = todas) */
  entidad: string;
  /** id de la persona, como texto del select ('' = todas) */
  usuarioId: string;
  /** 'YYYY-MM-DD', días completos en hora de Huejutla ('' = sin límite) */
  desde: string;
  hasta: string;
}

interface Toast {
  msg: string;
  tipo: 'exito' | 'error';
}

type ModoCarga = 'completo' | 'filtros' | 'silencioso';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = (): Record<string, string> => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

const MESES_NOMBRES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

const ZONA_NEGOCIO = 'America/Mexico_City';
const TAMANO_PAGINA = 50;
// La exportación pide páginas del máximo que acepta la API, hasta un tope
const PAGINA_EXPORTACION = 500;
const MAXIMO_EXPORTACION = 5000;
const ESPERA_FECHAS = 500;
const FILTROS_VACIOS: FiltrosAuditoria = { entidad: '', usuarioId: '', desde: '', hasta: '' };

const CAMPO_FILTRO = 'w-full min-w-0 px-3 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-700 bg-white focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500';
const BOTON_SECUNDARIO = 'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition-colors presionable disabled:cursor-not-allowed disabled:opacity-60';

function getMesesEnPeriodo(periodo: Periodo): number {
  if (periodo === 'trimestre') return 3;
  if (periodo === 'semestre') return 6;
  return 12;
}

function filtrarPorPeriodo<T extends { created_at: string }>(items: T[], periodo: Periodo): T[] {
  const ahora = new Date();
  const meses = getMesesEnPeriodo(periodo);
  const inicio = new Date(ahora.getFullYear(), ahora.getMonth() - meses, 1);
  return items.filter(item => new Date(item.created_at) >= inicio);
}

function filtrarPeriodoAnterior<T extends { created_at: string }>(items: T[], periodo: Periodo): T[] {
  const ahora = new Date();
  const meses = getMesesEnPeriodo(periodo);
  const inicioActual = new Date(ahora.getFullYear(), ahora.getMonth() - meses, 1);
  const inicioAnterior = new Date(ahora.getFullYear(), ahora.getMonth() - meses * 2, 1);
  return items.filter(item => {
    const fecha = new Date(item.created_at);
    return fecha >= inicioAnterior && fecha < inicioActual;
  });
}

function calcularCambio(actual: number, anterior: number): number {
  if (anterior === 0) return 0;
  return Math.round(((actual - anterior) / anterior) * 1000) / 10;
}

function computarReporteData(
  pedidos: Pedido[],
  reembolsos: Reembolso[],
  clientesTotales: number,
  periodo: Periodo
): ReporteData {
  const pedidosPeriodo = filtrarPorPeriodo(pedidos, periodo);
  const reembolsosPeriodo = filtrarPorPeriodo(reembolsos, periodo);

  const pedidosValidos = pedidosPeriodo.filter(p => p.estado !== 'cancelado');
  const ingresosBrutos = pedidosValidos.reduce((sum, p) => sum + (p.total || 0), 0);

  const reembolsosAprobados = reembolsosPeriodo
    .filter(r => r.estado === 'aprobado')
    .reduce((sum, r) => sum + (r.monto || 0), 0);

  const comisiones = Math.round(ingresosBrutos * 0.036);
  const neto = ingresosBrutos - reembolsosAprobados - comisiones;
  const margen = ingresosBrutos > 0 ? Math.round((neto / ingresosBrutos) * 1000) / 10 : 0;

  const emailsUnicos = new Set(pedidosPeriodo.map(p => p.cliente_email).filter(Boolean));
  const clientesPeriodo = emailsUnicos.size;

  const clv = clientesPeriodo > 0 ? Math.round(neto / clientesPeriodo) : 0;

  let cambioIngresos = 0;
  let cambioCli = 0;
  let cambioRet = 0;
  let cambioClv = 0;
  const tasaRetencion = clientesTotales > 0 ? Math.min(100, Math.round((clientesPeriodo / clientesTotales) * 100)) : 0;

  if (periodo !== 'anual') {
    const pedidosAnteriores = filtrarPeriodoAnterior(pedidos, periodo);
    const pedidosValidosAnt = pedidosAnteriores.filter(p => p.estado !== 'cancelado');
    const ingresosAnt = pedidosValidosAnt.reduce((sum, p) => sum + (p.total || 0), 0);
    const emailsAnt = new Set(pedidosAnteriores.map(p => p.cliente_email).filter(Boolean));
    const clientesAnt = emailsAnt.size;
    const netoAnt = ingresosAnt - (ingresosAnt * 0.036);
    const clvAnt = clientesAnt > 0 ? Math.round(netoAnt / clientesAnt) : 0;
    const retAnt = clientesTotales > 0 ? Math.min(100, Math.round((clientesAnt / clientesTotales) * 100)) : 0;

    cambioIngresos = calcularCambio(neto, netoAnt);
    cambioCli = calcularCambio(clientesPeriodo, clientesAnt);
    cambioRet = calcularCambio(tasaRetencion, retAnt);
    cambioClv = calcularCambio(clv, clvAnt);
  }

  const mesesCount = getMesesEnPeriodo(periodo);
  const ahora = new Date();
  const ingresosMensuales: IngresoMensual[] = [];

  for (let i = mesesCount - 1; i >= 0; i--) {
    const mesDate = new Date(ahora.getFullYear(), ahora.getMonth() - i, 1);
    const mes = mesDate.getMonth();
    const anio = mesDate.getFullYear();
    const valorMes = pedidosValidos
      .filter(p => {
        const d = new Date(p.created_at);
        return d.getMonth() === mes && d.getFullYear() === anio;
      })
      .reduce((sum, p) => sum + (p.total || 0), 0);
    ingresosMensuales.push({ label: MESES_NOMBRES[mes], valor: valorMes });
  }

  return {
    kpis: {
      ingresosNetos: Math.round(neto),
      cambio: cambioIngresos,
      clientesTotal: clientesPeriodo,
      cliCambio: cambioCli,
      tasaRetencion,
      retCambio: cambioRet,
      clv,
      clvCambio: cambioClv,
    },
    ingresosMensuales,
    rentabilidad: {
      ingresosBrutos: Math.round(ingresosBrutos),
      reembolsos: Math.round(reembolsosAprobados),
      comisiones: Math.round(comisiones),
      neto: Math.round(neto),
      margen,
    },
  };
}

// ── Fechas de la bitácora, siempre en hora de Huejutla ──

const FORMATO_FECHA_HORA = new Intl.DateTimeFormat('es-MX', {
  timeZone: ZONA_NEGOCIO, day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});
const FORMATO_ISO = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_NEGOCIO, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

/** '11 oct 2026, 10:42' */
const fechaHora = (iso: string): string => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : FORMATO_FECHA_HORA.format(d);
};

/** '2026-10-11 10:42:05' (ordenable en la hoja de cálculo) */
const fechaHoraIso = (fecha: Date): string => {
  const p = Object.fromEntries(FORMATO_ISO.formatToParts(fecha).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
};

const fechaCsv = (iso: string): string => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : fechaHoraIso(d);
};

/** Hoy del negocio, 'YYYY-MM-DD' */
const hoyNegocio = (): string => fechaHoraIso(new Date()).slice(0, 10);

const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Vacía o completa: mientras se teclea, el año del campo pasa por 0002, 0020… */
const fechaAplicable = (valor: string): boolean => valor === '' || (FECHA_ISO.test(valor) && valor >= '2000-01-01');

// ── CSV ──

// BOM: Excel abre el UTF-8 con los acentos correctos
const BOM_UTF8 = String.fromCharCode(0xfeff);

// Celdas siempre entre comillas. Contra inyección de fórmulas: una celda que
// empieza con = + - @ (o tabulador / retorno) la hoja de cálculo la ejecuta;
// con un apóstrofo delante queda como texto.
const INICIO_DE_FORMULA = /^[=+\-@\t\r]/;

const celdaCsv = (valor: string | number | null): string => {
  const texto = valor === null ? '' : String(valor);
  const seguro = INICIO_DE_FORMULA.test(texto) ? `'${texto}` : texto;
  return `"${seguro.replaceAll('"', '""')}"`;
};

const lineaCsv = (celdas: (string | number | null)[]): string => celdas.map(celdaCsv).join(',');

const describirFiltros = (f: FiltrosAuditoria, personas: PersonaAuditoria[]): string => {
  const partes: string[] = [];
  if (f.entidad) partes.push(`Entidad: ${etiquetaEntidad(f.entidad)}`);
  if (f.usuarioId) {
    const persona = personas.find(p => String(p.id) === f.usuarioId);
    partes.push(`Persona: ${persona ? nombreActor(persona.nombre, persona.apellido) : `ID ${f.usuarioId}`}`);
  }
  if (f.desde) partes.push(`Desde: ${f.desde}`);
  if (f.hasta) partes.push(`Hasta: ${f.hasta}`);
  return partes.length > 0 ? partes.join(' · ') : 'Sin filtros';
};

// ── Peticiones ──

const esAborto = (e: unknown): boolean => e instanceof DOMException && e.name === 'AbortError';

/** Mensaje para la persona: el del servidor o uno de conexión (fetch falla con TypeError en inglés) */
const textoError = (e: unknown): string =>
  e instanceof Error && !(e instanceof TypeError) && e.message
    ? e.message
    : 'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.';

const consultaAuditoria = (f: FiltrosAuditoria, limite: number, antesDeId: number | null): string => {
  const q = new URLSearchParams({ limite: String(limite) });
  if (f.entidad) q.set('entidad', f.entidad);
  if (f.usuarioId) q.set('usuario_id', f.usuarioId);
  if (f.desde) q.set('desde', f.desde);
  if (f.hasta) q.set('hasta', f.hasta);
  if (antesDeId !== null) q.set('antes_de_id', String(antesDeId));
  return q.toString();
};

async function pedirAuditoria(
  f: FiltrosAuditoria,
  limite: number,
  antesDeId: number | null,
  signal?: AbortSignal
): Promise<PaginaAuditoria> {
  const res = await fetch(`${API_URL}/api/reportes/auditoria?${consultaAuditoria(f, limite, antesDeId)}`, { headers: getHeaders(), signal });
  let data: RespuestaAuditoria | null;
  try {
    data = await res.json();
  } catch (e) {
    if (esAborto(e)) throw e;
    data = null;
  }
  if (!res.ok || !data?.success) {
    throw new Error(data?.message || 'No se pudo cargar la bitácora. Intenta de nuevo.');
  }
  const siguiente = typeof data.siguiente_antes_de_id === 'number' ? data.siguiente_antes_de_id : null;
  return {
    // detalles como texto y sin el escapado del sanitizador: así llegan a la lista y al CSV
    filas: (data.auditoria ?? []).map(f => ({ ...f, detalles: detallesLegibles(f.detalles) })),
    hayMas: data.hay_mas === true && siguiente !== null,
    siguiente,
    entidades: (data.entidades ?? []).filter((e): e is string => typeof e === 'string' && e !== ''),
    personas: data.personas ?? [],
  };
}

// ── Estado de la bitácora: filtros, páginas cargadas y refresco ──

function useBitacora() {
  const [filtros, setFiltros] = useState<FiltrosAuditoria>(FILTROS_VACIOS);
  const [filas, setFilas] = useState<FilaAuditoria[]>([]);
  const [hayMas, setHayMas] = useState(false);
  const [siguiente, setSiguiente] = useState<number | null>(null);
  const [entidades, setEntidades] = useState<string[]>([]);
  const [personas, setPersonas] = useState<PersonaAuditoria[]>([]);
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [errorMas, setErrorMas] = useState<string | null>(null);
  /** Primera fila agregada por "Cargar más": recibe el foco */
  const [enfocar, setEnfocar] = useState<number | null>(null);

  const secuencia = useRef(0);
  const controlador = useRef<AbortController | null>(null);
  const controladorMas = useRef<AbortController | null>(null);
  const enVuelo = useRef(false);
  const cargandoMasRef = useRef(false);
  const hayDatos = useRef(false);
  const filasRef = useRef<FilaAuditoria[]>([]);

  useEffect(() => {
    filasRef.current = filas;
  }, [filas]);

  // Una sola consulta viva: la más reciente gana y cancela la anterior
  // (también un "Cargar más" pendiente con los filtros viejos)
  const cargar = useCallback(async (modo: ModoCarga) => {
    controlador.current?.abort();
    controladorMas.current?.abort();
    const ctrl = new AbortController();
    controlador.current = ctrl;
    const turno = ++secuencia.current;
    enVuelo.current = true;
    if (modo === 'completo') {
      setCargando(true);
      setError(null);
    } else if (modo === 'filtros') {
      setActualizando(true);
    }

    try {
      const pagina = await pedirAuditoria(filtros, TAMANO_PAGINA, null, ctrl.signal);
      if (turno !== secuencia.current) return;
      setEntidades(pagina.entidades);
      setPersonas(pagina.personas);
      const actuales = filasRef.current;
      const tope = modo === 'silencioso' && hayDatos.current && actuales.length > 0 ? actuales[0].id : null;
      const nuevas = tope === null ? [] : pagina.filas.filter(f => f.id > tope);
      // Refresco: si la página empalma con lo que ya hay, los movimientos
      // nuevos se agregan arriba y se conserva lo cargado con "Cargar más"
      if (tope !== null && (nuevas.length < pagina.filas.length || !pagina.hayMas)) {
        if (nuevas.length > 0) setFilas([...nuevas, ...actuales]);
      } else {
        setFilas(pagina.filas);
        setHayMas(pagina.hayMas);
        setSiguiente(pagina.siguiente);
        setErrorMas(null);
      }
      setError(null);
      hayDatos.current = true;
    } catch (e) {
      if (esAborto(e) || turno !== secuencia.current) return;
      // Un refresco silencioso que falla conserva lo que hay en pantalla;
      // con filtros nuevos, la lista vieja ya no corresponde y se descarta
      if (modo !== 'silencioso' || !hayDatos.current) {
        hayDatos.current = false;
        setFilas([]);
        setHayMas(false);
        setSiguiente(null);
        setError(textoError(e));
      }
    } finally {
      if (turno === secuencia.current) {
        enVuelo.current = false;
        setCargando(false);
        setActualizando(false);
      }
    }
  }, [filtros]);

  // Filtros nuevos: la lista anterior se queda atenuada mientras llega la nueva
  useEffect(() => {
    void cargar(hayDatos.current ? 'filtros' : 'completo');
  }, [cargar]);

  useEffect(() => () => {
    controlador.current?.abort();
    controladorMas.current?.abort();
  }, []);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(() => {
    if (!enVuelo.current && !cargandoMasRef.current) void cargar('silencioso');
  }, 60000);

  const cargarMas = useCallback(async () => {
    if (siguiente === null || cargandoMasRef.current || enVuelo.current) return;
    const turno = secuencia.current;
    const ctrl = new AbortController();
    controladorMas.current = ctrl;
    cargandoMasRef.current = true;
    setCargandoMas(true);
    setErrorMas(null);
    try {
      const pagina = await pedirAuditoria(filtros, TAMANO_PAGINA, siguiente, ctrl.signal);
      if (turno !== secuencia.current) return;
      const previas = filasRef.current;
      const vistas = new Set(previas.map(f => f.id));
      const nuevas = pagina.filas.filter(f => !vistas.has(f.id));
      setFilas([...previas, ...nuevas]);
      setHayMas(pagina.hayMas);
      setSiguiente(pagina.siguiente);
      if (nuevas.length > 0) setEnfocar(nuevas[0].id);
    } catch (e) {
      if (esAborto(e) || turno !== secuencia.current) return;
      setErrorMas(textoError(e));
    } finally {
      cargandoMasRef.current = false;
      setCargandoMas(false);
    }
  }, [filtros, siguiente]);

  const aplicarFiltros = useCallback((nuevos: FiltrosAuditoria) => {
    setFiltros(prev => (
      prev.entidad === nuevos.entidad && prev.usuarioId === nuevos.usuarioId && prev.desde === nuevos.desde && prev.hasta === nuevos.hasta
        ? prev
        : nuevos
    ));
  }, []);

  const reintentar = useCallback(() => { void cargar('completo'); }, [cargar]);
  const limpiarEnfoque = useCallback(() => setEnfocar(null), []);

  return {
    filtros, aplicarFiltros, filas, hayMas, entidades, personas,
    cargando, actualizando, error, cargandoMas, errorMas,
    cargarMas, reintentar, enfocar, limpiarEnfoque,
  };
}

type Bitacora = ReturnType<typeof useBitacora>;

// Detalles largos (p. ej. el JSON de las filas técnicas): dos líneas y "Ver completo"
const LIMITE_DETALLES = 160;

const DetallesFila: React.FC<{ texto: string }> = ({ texto }) => {
  const [abierto, setAbierto] = useState(false);
  const id = useId();
  const largo = texto.length > LIMITE_DETALLES;
  return (
    <div className="mt-1">
      <p id={id} className={`text-xs text-gray-600 break-words ${largo && !abierto ? 'line-clamp-2' : ''}`}>{texto}</p>
      {largo && (
        <button
          type="button"
          onClick={() => setAbierto(a => !a)}
          aria-expanded={abierto}
          aria-controls={id}
          className="mt-0.5 text-xs font-semibold text-purple-700 hover:underline rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
        >
          {abierto ? 'Ver menos' : 'Ver completo'}
        </button>
      )}
    </div>
  );
};

const FilaBitacora: React.FC<{ fila: FilaAuditoria }> = ({ fila }) => {
  const estilo = estiloEntidad(fila.entidad);
  const Icono = estilo.icono;
  const rol = etiquetaRol(fila.usuario_rol);
  return (
    <li
      id={`bitacora-${fila.id}`}
      tabIndex={-1}
      className="tarjeta-admin p-4 flex items-start gap-3 sm:gap-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
    >
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${estilo.chip}`} aria-hidden="true">
        <Icono size={18} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="text-sm font-semibold text-gray-800 break-words min-w-0">{fila.accion}</p>
          <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${estilo.chip}`}>
            {estilo.etiqueta}
            {fila.entidad_id !== null && <span className="font-normal"> · ID {fila.entidad_id}</span>}
          </span>
        </div>
        {fila.detalles && <DetallesFila texto={fila.detalles} />}
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500">
          <span className="break-words min-w-0">
            <span className="font-semibold text-gray-700">{nombreActor(fila.usuario_nombre, fila.usuario_apellido)}</span>
            {rol && ` · ${rol}`}
          </span>
          <span className="flex items-center gap-1">
            <Clock size={11} aria-hidden="true" />
            <time dateTime={fila.created_at}>{fechaHora(fila.created_at)}</time>
          </span>
          {fila.ip && <span className="break-all">IP {fila.ip}</span>}
        </p>
      </div>
    </li>
  );
};

// Pestaña Auditoría: filtros del servidor, lista paginada y estados
const PanelAuditoria: React.FC<{ bitacora: Bitacora }> = ({ bitacora }) => {
  const {
    filtros, aplicarFiltros, filas, hayMas, entidades, personas,
    cargando, actualizando, error, cargandoMas, errorMas,
    cargarMas, reintentar, enfocar, limpiarEnfoque,
  } = bitacora;
  const idTitulo = useId();
  const idEntidad = useId();
  const idPersona = useId();
  const idDesde = useId();
  const idHasta = useId();
  const idErrorFechas = useId();
  const [desde, setDesde] = useState(filtros.desde);
  const [hasta, setHasta] = useState(filtros.hasta);
  const [hoy] = useState(hoyNegocio);

  const fechasValidas = fechaAplicable(desde) && fechaAplicable(hasta);
  const fechasInvertidas = fechasValidas && desde !== '' && hasta !== '' && desde > hasta;

  // Las fechas se aplican cuando se dejan de teclear
  useEffect(() => {
    if (desde === filtros.desde && hasta === filtros.hasta) return;
    if (!fechasValidas || fechasInvertidas) return;
    const espera = window.setTimeout(() => aplicarFiltros({ ...filtros, desde, hasta }), ESPERA_FECHAS);
    return () => window.clearTimeout(espera);
  }, [desde, hasta, fechasValidas, fechasInvertidas, filtros, aplicarFiltros]);

  // "Cargar más": el foco pasa al primer movimiento nuevo
  useEffect(() => {
    if (enfocar === null) return;
    document.getElementById(`bitacora-${enfocar}`)?.focus();
    limpiarEnfoque();
  }, [enfocar, limpiarEnfoque]);

  const opcionesEntidad = useMemo(() => {
    const claves = new Set(entidades);
    // La elegida siempre aparece, aunque la lista del servidor cambie
    if (filtros.entidad) claves.add(filtros.entidad);
    return [...claves]
      .map(clave => ({ clave, etiqueta: etiquetaEntidad(clave) }))
      .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, 'es'));
  }, [entidades, filtros.entidad]);

  const personaElegidaFuera = filtros.usuarioId !== '' && !personas.some(p => String(p.id) === filtros.usuarioId);

  const hayFiltros = filtros.entidad !== '' || filtros.usuarioId !== '' || filtros.desde !== '' || filtros.hasta !== '' || desde !== '' || hasta !== '';

  const limpiar = () => {
    setDesde('');
    setHasta('');
    aplicarFiltros(FILTROS_VACIOS);
  };

  let resumen = '';
  if (cargando) resumen = 'Cargando movimientos…';
  else if (actualizando) resumen = 'Actualizando…';
  else if (!error) resumen = `Mostrando ${filas.length} ${filas.length === 1 ? 'movimiento' : 'movimientos'}${hayMas ? '; hay más antiguos' : ''}`;

  return (
    <div className="space-y-4">
      <section aria-labelledby={idTitulo} className="tarjeta-admin p-4">
        <h3 id={idTitulo} className="sr-only">Filtros de la bitácora</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="min-w-0">
            <label htmlFor={idEntidad} className="block text-xs font-medium text-gray-600 mb-1">Entidad</label>
            <select
              id={idEntidad}
              value={filtros.entidad}
              onChange={(e) => aplicarFiltros({ ...filtros, entidad: e.target.value })}
              className={`${CAMPO_FILTRO} cursor-pointer`}
            >
              <option value="">Todas las entidades</option>
              {opcionesEntidad.map(o => <option key={o.clave} value={o.clave}>{o.etiqueta}</option>)}
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor={idPersona} className="block text-xs font-medium text-gray-600 mb-1">Persona</label>
            <select
              id={idPersona}
              value={filtros.usuarioId}
              onChange={(e) => aplicarFiltros({ ...filtros, usuarioId: e.target.value })}
              className={`${CAMPO_FILTRO} cursor-pointer`}
            >
              <option value="">Todas las personas</option>
              {personaElegidaFuera && <option value={filtros.usuarioId}>Persona ID {filtros.usuarioId}</option>}
              {personas.map(p => (
                <option key={p.id} value={String(p.id)}>
                  {nombreActor(p.nombre, p.apellido)}{p.rol ? ` · ${etiquetaRol(p.rol)}` : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor={idDesde} className="block text-xs font-medium text-gray-600 mb-1">Desde</label>
            <input
              id={idDesde}
              type="date"
              value={desde}
              max={hasta || hoy}
              onChange={(e) => setDesde(e.target.value)}
              aria-invalid={fechasInvertidas || undefined}
              aria-describedby={fechasInvertidas ? idErrorFechas : undefined}
              className={CAMPO_FILTRO}
            />
          </div>
          <div className="min-w-0">
            <label htmlFor={idHasta} className="block text-xs font-medium text-gray-600 mb-1">Hasta</label>
            <input
              id={idHasta}
              type="date"
              value={hasta}
              min={desde || undefined}
              max={hoy}
              onChange={(e) => setHasta(e.target.value)}
              aria-invalid={fechasInvertidas || undefined}
              aria-describedby={fechasInvertidas ? idErrorFechas : undefined}
              className={CAMPO_FILTRO}
            />
          </div>
        </div>
        {fechasInvertidas && (
          <p id={idErrorFechas} role="alert" className="mt-2 flex items-start gap-1.5 text-xs font-medium text-red-600">
            <AlertTriangle size={14} className="flex-shrink-0 mt-px" aria-hidden="true" />
            «Desde» es posterior a «Hasta»: corrige una de las dos fechas. Mientras tanto se muestra el rango anterior.
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-gray-500" role="status" aria-live="polite">{resumen}</p>
          {hayFiltros && (
            <button
              type="button"
              onClick={limpiar}
              className="text-xs font-semibold text-purple-700 hover:underline rounded px-1 py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </section>

      {cargando ? (
        <div className="space-y-2" aria-hidden="true">
          {[0, 1, 2, 3, 4].map(i => <div key={i} className="h-20 esqueleto" />)}
        </div>
      ) : error ? (
        <div role="alert" className="tarjeta-admin px-6 py-10 text-center anim-aparicion">
          <div className="mx-auto mb-3 w-12 h-12 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center">
            <CircleAlert size={24} aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold text-gray-700">No pudimos cargar la bitácora</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">{error}</p>
          <button type="button" onClick={reintentar} className={`${BOTON_SECUNDARIO} mt-4`}>
            <RefreshCw size={16} aria-hidden="true" /> Reintentar
          </button>
        </div>
      ) : filas.length === 0 ? (
        <div className="tarjeta-admin px-6 py-10 text-center anim-aparicion">
          <div className="mx-auto mb-3 w-12 h-12 rounded-2xl bg-gray-100 text-gray-400 flex items-center justify-center">
            {hayFiltros ? <SearchX size={24} aria-hidden="true" /> : <History size={24} aria-hidden="true" />}
          </div>
          <h3 className="text-base font-semibold text-gray-700">
            {hayFiltros ? 'No hay movimientos con estos filtros' : 'Aún no hay movimientos registrados'}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">
            {hayFiltros
              ? 'Prueba con otra entidad, otra persona o un rango de fechas más amplio.'
              : 'Cada cambio del personal (productos, precios, usuarios, comandas…) aparecerá aquí con quién lo hizo y cuándo.'}
          </p>
          {hayFiltros && (
            <button type="button" onClick={limpiar} className={`${BOTON_SECUNDARIO} mt-4`}>Limpiar filtros</button>
          )}
        </div>
      ) : (
        <>
          <ul
            aria-label="Movimientos de la bitácora"
            aria-busy={actualizando}
            className={`space-y-2 lista-escalonada transition-opacity ${actualizando ? 'opacity-60' : ''}`}
          >
            {filas.map(f => <FilaBitacora key={f.id} fila={f} />)}
          </ul>
          {(hayMas || errorMas) && (
            <div className="flex flex-col items-center gap-2 pt-1">
              {errorMas && <p role="alert" className="text-sm text-red-600 text-center">{errorMas}</p>}
              {hayMas && (
                <button
                  type="button"
                  onClick={() => void cargarMas()}
                  disabled={cargandoMas || actualizando}
                  aria-busy={cargandoMas}
                  className={BOTON_SECUNDARIO}
                >
                  {cargandoMas
                    ? <><Loader2 size={16} className="animate-spin" aria-hidden="true" /> Cargando…</>
                    : errorMas ? <><RefreshCw size={16} aria-hidden="true" /> Reintentar</> : 'Cargar más'}
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

const ReportesAuditoria: React.FC = () => {
  // La pestaña vive en la URL (?vista=auditoria): Actividad del equipo enlaza directo a la bitácora
  const [params, setParams] = useSearchParams();
  const vista: VistaActiva = params.get('vista') === 'auditoria' ? 'auditoria' : 'reportes';
  const [periodo, setPeriodo] = useState<Periodo>('trimestre');
  const [toast, setToast] = useState<Toast | null>(null);
  const [exportando, setExportando] = useState(false);

  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [reembolsos, setReembolsos] = useState<Reembolso[]>([]);
  const [clientesTotales, setClientesTotales] = useState(0);
  const [cargandoReportes, setCargandoReportes] = useState(true);
  const [errorReportes, setErrorReportes] = useState<string | null>(null);

  const bitacora = useBitacora();

  const mostrarToast = useCallback((msg: string, tipo: Toast['tipo']) => {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const cambiarVista = (nueva: VistaActiva) => {
    if (nueva === vista) return;
    setParams(previos => {
      const siguientes = new URLSearchParams(previos);
      if (nueva === 'auditoria') siguientes.set('vista', 'auditoria');
      else siguientes.delete('vista');
      return siguientes;
    }, { replace: true });
  };

  const cargarDatosReportes = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCargandoReportes(true);
      setErrorReportes(null);
    }
    try {
      const [resPedidos, resReembolsos, resUsuarios] = await Promise.all([
        fetch(`${API_URL}/api/pedidos`, { headers: getHeaders() }),
        fetch(`${API_URL}/api/reembolsos`, { headers: getHeaders() }),
        fetch(`${API_URL}/api/usuarios`, { headers: getHeaders() }),
      ]);

      if (!resPedidos.ok) throw new Error('Error al cargar pedidos');
      if (!resReembolsos.ok) throw new Error('Error al cargar reembolsos');
      if (!resUsuarios.ok) throw new Error('Error al cargar usuarios');

      const dataPedidos = await resPedidos.json();
      const dataReembolsos = await resReembolsos.json();
      const dataUsuarios = await resUsuarios.json();

      const listaPedidos: Pedido[] = Array.isArray(dataPedidos) ? dataPedidos : (dataPedidos.pedidos || []);
      const listaReembolsos: Reembolso[] = Array.isArray(dataReembolsos) ? dataReembolsos : (dataReembolsos.reembolsos || []);
      const listaUsuarios: { rol?: string }[] = Array.isArray(dataUsuarios) ? dataUsuarios : (dataUsuarios.usuarios || []);

      const clientesCount = listaUsuarios.filter(u => u.rol === 'cliente' || u.rol === 'Cliente').length || listaUsuarios.length;

      setPedidos(listaPedidos);
      setReembolsos(listaReembolsos);
      setClientesTotales(clientesCount);
    } catch (err) {
      if (!silencioso) {
        const mensaje = err instanceof Error ? err.message : 'Error desconocido';
        setErrorReportes(mensaje);
      }
    } finally {
      if (!silencioso) setCargandoReportes(false);
    }
  }, []);

  useEffect(() => {
    cargarDatosReportes();
  }, [cargarDatosReportes]);

  // Datos al momento: se refrescan solos sin recargar la página
  // (la bitácora tiene su propio refresco en useBitacora)
  useAutoRefresh(() => {
    cargarDatosReportes(true);
  }, 60000);

  const d: ReporteData = cargandoReportes
    ? {
        kpis: { ingresosNetos: 0, cambio: 0, clientesTotal: 0, cliCambio: 0, tasaRetencion: 0, retCambio: 0, clv: 0, clvCambio: 0 },
        ingresosMensuales: [],
        rentabilidad: { ingresosBrutos: 0, reembolsos: 0, comisiones: 0, neto: 0, margen: 0 },
      }
    : computarReporteData(pedidos, reembolsos, clientesTotales, periodo);

  const paleta = paletaGraficas();

  const exportarReportes = () => {
    const filas = [
      ['Reporte Ejecutivo - Pier Reposteria'], [`Periodo: ${periodo}`], [''],
      ['Ingresos netos', `$${d.kpis.ingresosNetos}`], ['Clientes', `${d.kpis.clientesTotal}`], ['Retencion', `${d.kpis.tasaRetencion}%`], ['CLV', `$${d.kpis.clv}`], [''],
      ['Mes', 'Ingresos'], ...d.ingresosMensuales.map(m => [m.label, `$${m.valor}`]), [''],
      ['Rentabilidad'], ['Brutos', `$${d.rentabilidad.ingresosBrutos}`], ['Reembolsos', `-$${d.rentabilidad.reembolsos}`], ['Comisiones', `-$${d.rentabilidad.comisiones}`], ['Neto', `$${d.rentabilidad.neto}`],
    ];
    const csv = filas.map(f => f.join(',')).join('\n');
    const blob = new Blob([BOM_UTF8 + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `reportes-${periodo}-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    mostrarToast('Exportado', 'exito');
  };

  // Exporta TODO lo que coincide con los filtros aplicados (no solo lo
  // cargado en pantalla), en páginas grandes y con un tope
  const exportarBitacora = async () => {
    const { filtros, personas } = bitacora;
    setExportando(true);
    try {
      const filas: FilaAuditoria[] = [];
      let antesDe: number | null = null;
      let recortada = false;
      do {
        const pagina = await pedirAuditoria(filtros, PAGINA_EXPORTACION, antesDe);
        filas.push(...pagina.filas);
        antesDe = pagina.hayMas ? pagina.siguiente : null;
        if (antesDe !== null && filas.length >= MAXIMO_EXPORTACION) {
          recortada = true;
          antesDe = null;
        }
      } while (antesDe !== null);

      const lineas = [
        lineaCsv(['Bitácora de cambios - Pier Repostería']),
        lineaCsv([`Filtros: ${describirFiltros(filtros, personas)}`]),
        lineaCsv([`Generado: ${fechaHoraIso(new Date())} (hora de Huejutla)`]),
        ...(recortada ? [lineaCsv([`Solo los ${filas.length} movimientos más recientes: acota las fechas para exportar el resto`])] : []),
        '',
        lineaCsv(['Fecha (hora de Huejutla)', 'Persona', 'Rol', 'Acción', 'Entidad', 'ID de la entidad', 'Detalles', 'IP']),
        ...filas.map(f => lineaCsv([
          fechaCsv(f.created_at),
          nombreActor(f.usuario_nombre, f.usuario_apellido),
          etiquetaRol(f.usuario_rol),
          f.accion,
          etiquetaEntidad(f.entidad),
          f.entidad_id,
          f.detalles,
          f.ip,
        ])),
      ];
      const blob = new Blob([BOM_UTF8 + lineas.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `auditoria-${hoyNegocio()}.csv`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      mostrarToast(
        recortada
          ? `Exportados los ${filas.length} movimientos más recientes`
          : `Exportado: ${filas.length} ${filas.length === 1 ? 'movimiento' : 'movimientos'}`,
        'exito'
      );
    } catch (e) {
      mostrarToast(textoError(e), 'error');
    } finally {
      setExportando(false);
    }
  };

  const exportarCSV = () => {
    if (vista === 'reportes') exportarReportes();
    else void exportarBitacora();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="min-w-0"><h2 className="text-2xl font-bold text-gray-800">Reportes y Auditoría</h2><p className="text-sm text-gray-500 mt-1">Análisis estratégico y trazabilidad de acciones</p></div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1">
            <button type="button" aria-pressed={vista === 'reportes'} onClick={() => cambiarVista('reportes')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all presionable ${vista === 'reportes' ? 'bg-[#2d1b4e] text-white' : 'text-gray-600 hover:bg-gray-100'}`}><BarChart3 size={14} className="inline mr-1" aria-hidden="true" />Reportes</button>
            <button type="button" aria-pressed={vista === 'auditoria'} onClick={() => cambiarVista('auditoria')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all presionable ${vista === 'auditoria' ? 'bg-[#2d1b4e] text-white' : 'text-gray-600 hover:bg-gray-100'}`}><Shield size={14} className="inline mr-1" aria-hidden="true" />Auditoría</button>
          </div>
          <button
            type="button"
            onClick={exportarCSV}
            disabled={exportando}
            aria-busy={exportando}
            aria-label={vista === 'reportes' ? 'Exportar reportes a CSV' : 'Exportar la bitácora a CSV'}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {exportando ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Download size={16} aria-hidden="true" />} CSV
          </button>
        </div>
      </div>

      {vista === 'reportes' && (<>
        <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 w-fit">
          {(['trimestre', 'semestre', 'anual'] as const).map(p => (
            <button key={p} onClick={() => setPeriodo(p)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${periodo === p ? 'bg-[#2d1b4e] text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
              {p === 'trimestre' ? 'Trimestre' : p === 'semestre' ? 'Semestre' : 'Año'}
            </button>
          ))}
        </div>

        {cargandoReportes ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lista-escalonada">
              <div className="h-32 esqueleto" /><div className="h-32 esqueleto" /><div className="h-32 esqueleto" /><div className="h-32 esqueleto" />
            </div>
            <div className="h-72 esqueleto" />
          </div>
        ) : errorReportes ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
            <p className="text-red-600 font-medium">{errorReportes}</p>
          </div>
        ) : (<>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lista-escalonada">
            {[
              { icon: DollarSign, label: 'Ingresos netos', val: `$${d.kpis.ingresosNetos.toLocaleString('es-MX')}`, cambio: d.kpis.cambio, bg: 'bg-green-50', color: 'text-green-600' },
              { icon: Users, label: 'Clientes totales', val: d.kpis.clientesTotal, cambio: d.kpis.cliCambio, bg: 'bg-purple-50', color: 'text-purple-600' },
              { icon: Target, label: 'Retencion', val: `${d.kpis.tasaRetencion}%`, cambio: d.kpis.retCambio, bg: 'bg-blue-50', color: 'text-blue-600' },
              { icon: Star, label: 'CLV promedio', val: `$${d.kpis.clv.toLocaleString('es-MX')}`, cambio: d.kpis.clvCambio, bg: 'bg-pier-dorado/10', color: 'text-pier-dorado' },
            ].map((k, i) => (
              <div key={i} className="tarjeta-admin tarjeta-admin-hover p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className={`w-10 h-10 ${k.bg} rounded-lg flex items-center justify-center`}><k.icon size={20} className={k.color} /></div>
                  {k.cambio > 0 && <span className="flex items-center gap-1 text-xs font-semibold text-green-600"><ArrowUpRight size={14} />{k.cambio}%</span>}
                </div>
                <p className="text-2xl font-bold text-gray-800">{k.val}</p><p className="text-xs text-gray-500 mt-1">{k.label}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
              <h3 className="text-lg font-bold text-gray-800">Ingresos mensuales</h3>
              <p className="text-xs text-gray-500 mb-4">Ingresos del período por mes</p>
              {d.ingresosMensuales.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={d.ingresosMensuales} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={paleta.rejilla} vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: paleta.textoSuave, fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: paleta.textoSuave, fontSize: 12 }} axisLine={false} tickLine={false}
                      tickFormatter={(v: number) => (v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`)} />
                    <Tooltip
                      formatter={(v) => [`$${Number(v ?? 0).toLocaleString('es-MX')}`, 'Ingresos']}
                      contentStyle={{ borderRadius: 12, border: '1px solid #f3f4f6', fontSize: 13 }}
                      cursor={{ fill: paleta.arena }}
                    />
                    <Bar dataKey="valor" fill={paleta.verde} radius={[4, 4, 0, 0]} maxBarSize={42} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-gray-400 text-center py-10">Sin datos para este periodo</p>
              )}
            </div>

            <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
              <h3 className="font-bold text-gray-800 mb-4">Rentabilidad</h3>
              <div className="space-y-3">
                <div className="flex justify-between"><span className="text-sm text-gray-500">Ingresos brutos</span><span className="text-sm font-bold text-gray-800">${d.rentabilidad.ingresosBrutos.toLocaleString('es-MX')}</span></div>
                <div className="flex justify-between"><span className="text-sm text-red-500">Reembolsos</span><span className="text-sm font-medium text-red-600">-${d.rentabilidad.reembolsos.toLocaleString('es-MX')}</span></div>
                <div className="flex justify-between"><span className="text-sm text-gray-500">Comisiones</span><span className="text-sm font-medium text-gray-600">-${d.rentabilidad.comisiones.toLocaleString('es-MX')}</span></div>
                <div className="border-t border-gray-100 pt-3 flex justify-between"><span className="text-sm font-bold text-gray-800">Neto</span><span className="text-lg font-bold text-green-600">${d.rentabilidad.neto.toLocaleString('es-MX')}</span></div>
                <div className="p-3 bg-green-50 rounded-xl text-center"><p className="text-xs text-green-700">Margen neto: <span className="font-bold">{d.rentabilidad.margen}%</span></p></div>
              </div>
            </div>
          </div>
        </>)}
      </>)}

      {vista === 'auditoria' && <PanelAuditoria bitacora={bitacora} />}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up" role="status">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito'
              ? <Download size={18} className="text-green-600" aria-hidden="true" />
              : <AlertTriangle size={18} className="text-red-600" aria-hidden="true" />}
            <p className="text-sm font-medium">{toast.msg}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportesAuditoria;
