import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Download, History, RefreshCw, SearchX } from 'lucide-react';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import Aviso, { type TonoAviso } from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import EstadoVacio from '../../components/admin/EstadoVacio';
import Insignia from '../../components/admin/Insignia';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { descargarCsv, lineaCsv } from '../../utils/csv';
import { detallesLegibles, etiquetaEntidad, etiquetaRol, nombreActor } from '../../utils/etiquetasAuditoria';

// Bitácora de Dirección (contrato Diseno_Panel_Direccion.md §3): la pestaña
// Auditoría que vivía en Reportes, como página propia. Mismo funcionamiento:
// GET /api/reportes/auditoria (Diseno_Bitacora.md §4) con filtros del
// servidor, páginas con "Cargar más", refresco solo y exportación a CSV.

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

type ModoCarga = 'completo' | 'filtros' | 'silencioso';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = (): Record<string, string> => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

const ZONA_NEGOCIO = 'America/Mexico_City';
const TAMANO_PAGINA = 50;
// La exportación pide páginas del máximo que acepta la API, hasta un tope
const PAGINA_EXPORTACION = 500;
const MAXIMO_EXPORTACION = 5000;
const ESPERA_FECHAS = 500;
const FILTROS_VACIOS: FiltrosAuditoria = { entidad: '', usuarioId: '', desde: '', hasta: '' };

const CAMPO =
  'h-9 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento';
const ETIQUETA = 'mb-1.5 block text-sm font-medium text-stone-700';
const BOTON_TEXTO = 'rounded text-sm font-medium text-acento hover:underline';

// ── Fechas, siempre en hora de Huejutla ──

const FORMATO_FECHA_HORA = new Intl.DateTimeFormat('es-MX', {
  timeZone: ZONA_NEGOCIO, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});
const FORMATO_ISO = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_NEGOCIO, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

/** '11 oct 2026, 10:42 a.m.' */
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

type EstadoBitacora = ReturnType<typeof useBitacora>;

// Detalles largos (p. ej. el JSON de las filas técnicas): dos líneas y "Ver completo"
const LIMITE_DETALLES = 160;

const DetallesFila = ({ texto }: { texto: string }) => {
  const [abierto, setAbierto] = useState(false);
  const id = useId();
  const largo = texto.length > LIMITE_DETALLES;
  return (
    <div className="mt-1">
      <p id={id} className={`break-words text-sm text-stone-600 ${largo && !abierto ? 'line-clamp-2' : ''}`}>{texto}</p>
      {largo && (
        <button
          type="button"
          onClick={() => setAbierto(a => !a)}
          aria-expanded={abierto}
          aria-controls={id}
          className={`mt-0.5 ${BOTON_TEXTO}`}
        >
          {abierto ? 'Ver menos' : 'Ver completo'}
        </button>
      )}
    </div>
  );
};

// Un movimiento por renglón, como en una libreta: la fecha a la izquierda y
// qué se hizo, sobre qué y quién a la derecha
const FilaBitacora = ({ fila }: { fila: FilaAuditoria }) => {
  const rol = etiquetaRol(fila.usuario_rol);
  return (
    <li
      id={`bitacora-${fila.id}`}
      tabIndex={-1}
      className="grid gap-x-6 gap-y-1 px-4 py-3 sm:grid-cols-[11rem_minmax(0,1fr)] sm:px-5"
    >
      <time dateTime={fila.created_at} className="text-xs tabular-nums text-stone-500 sm:pt-0.5">
        {fechaHora(fila.created_at)}
      </time>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="min-w-0 break-words text-sm font-medium text-stone-900">{fila.accion}</p>
          <Insignia>
            {etiquetaEntidad(fila.entidad)}
            {fila.entidad_id !== null && <span className="text-stone-500">· ID {fila.entidad_id}</span>}
          </Insignia>
        </div>
        {fila.detalles && <DetallesFila texto={fila.detalles} />}
        <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-stone-500">
          <span className="min-w-0 break-words">
            <span className="font-medium text-stone-700">{nombreActor(fila.usuario_nombre, fila.usuario_apellido)}</span>
            {rol && ` · ${rol}`}
          </span>
          {fila.ip && <span className="break-all">IP {fila.ip}</span>}
        </p>
      </div>
    </li>
  );
};

// Filtros del servidor, lista paginada y estados
const PanelBitacora = ({ bitacora }: { bitacora: EstadoBitacora }) => {
  const {
    filtros, aplicarFiltros, filas, hayMas, entidades, personas,
    cargando, actualizando, error, cargandoMas, errorMas,
    cargarMas, reintentar, enfocar, limpiarEnfoque,
  } = bitacora;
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
    <>
      <section aria-label="Filtros de la bitácora" className="tarjeta-admin p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="min-w-0">
            <label htmlFor={idEntidad} className={ETIQUETA}>Entidad</label>
            <select
              id={idEntidad}
              value={filtros.entidad}
              onChange={(e) => aplicarFiltros({ ...filtros, entidad: e.target.value })}
              className={`${CAMPO} cursor-pointer`}
            >
              <option value="">Todas las entidades</option>
              {opcionesEntidad.map(o => <option key={o.clave} value={o.clave}>{o.etiqueta}</option>)}
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor={idPersona} className={ETIQUETA}>Persona</label>
            <select
              id={idPersona}
              value={filtros.usuarioId}
              onChange={(e) => aplicarFiltros({ ...filtros, usuarioId: e.target.value })}
              className={`${CAMPO} cursor-pointer`}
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
            <label htmlFor={idDesde} className={ETIQUETA}>Desde</label>
            <input
              id={idDesde}
              type="date"
              value={desde}
              max={hasta || hoy}
              onChange={(e) => setDesde(e.target.value)}
              aria-invalid={fechasInvertidas || undefined}
              aria-describedby={fechasInvertidas ? idErrorFechas : undefined}
              className={CAMPO}
            />
          </div>
          <div className="min-w-0">
            <label htmlFor={idHasta} className={ETIQUETA}>Hasta</label>
            <input
              id={idHasta}
              type="date"
              value={hasta}
              min={desde || undefined}
              max={hoy}
              onChange={(e) => setHasta(e.target.value)}
              aria-invalid={fechasInvertidas || undefined}
              aria-describedby={fechasInvertidas ? idErrorFechas : undefined}
              className={CAMPO}
            />
          </div>
        </div>
        {fechasInvertidas && (
          <p id={idErrorFechas} role="alert" className="mt-3 text-sm text-red-700">
            «Desde» es posterior a «Hasta»: corrige una de las dos fechas. Mientras tanto se muestra el rango anterior.
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-stone-500" role="status" aria-live="polite">{resumen}</p>
          {hayFiltros && (
            <button type="button" onClick={limpiar} className={BOTON_TEXTO}>
              Limpiar filtros
            </button>
          )}
        </div>
      </section>

      {error ? (
        <Aviso
          tono="error"
          titulo="No pudimos cargar la bitácora"
          accion={<Boton variante="secundario" icono={RefreshCw} onClick={reintentar}>Reintentar</Boton>}
        >
          {error}
        </Aviso>
      ) : (
        <section aria-label="Movimientos" className="tarjeta-admin overflow-hidden">
          {cargando ? (
            <div className="divide-y divide-stone-100" aria-hidden="true">
              {[0, 1, 2, 3, 4].map(i => (
                <div key={i} className="grid gap-x-6 gap-y-2 px-4 py-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:px-5">
                  <div className="h-3 w-28 rounded bg-stone-100" />
                  <div className="space-y-2">
                    <div className="h-4 w-1/2 rounded bg-stone-100" />
                    <div className="h-3 w-1/3 rounded bg-stone-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : filas.length === 0 ? (
            <EstadoVacio
              icono={hayFiltros ? SearchX : History}
              titulo={hayFiltros ? 'No hay movimientos con estos filtros' : 'Aún no hay movimientos registrados'}
              descripcion={hayFiltros
                ? 'Prueba con otra entidad, otra persona o un rango de fechas más amplio.'
                : 'Cada cambio del personal (productos, precios, usuarios, comandas…) aparecerá aquí con quién lo hizo y cuándo.'}
              accion={hayFiltros ? <Boton variante="secundario" onClick={limpiar}>Limpiar filtros</Boton> : undefined}
            />
          ) : (
            <>
              <ul
                aria-label="Movimientos de la bitácora"
                aria-busy={actualizando}
                className={`divide-y divide-stone-100 transition-opacity ${actualizando ? 'opacity-60' : ''}`}
              >
                {filas.map(f => <FilaBitacora key={f.id} fila={f} />)}
              </ul>
              {(hayMas || errorMas) && (
                <div className="flex flex-col items-center gap-2 border-t border-stone-200 px-4 py-3">
                  {errorMas && <p role="alert" className="text-center text-sm text-red-700">{errorMas}</p>}
                  {hayMas && (
                    <Boton
                      variante="secundario"
                      icono={errorMas ? RefreshCw : undefined}
                      onClick={() => void cargarMas()}
                      disabled={actualizando}
                      cargando={cargandoMas}
                    >
                      {cargandoMas ? 'Cargando…' : errorMas ? 'Reintentar' : 'Cargar más'}
                    </Boton>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      )}
    </>
  );
};

const Bitacora = () => {
  const bitacora = useBitacora();
  const [exportando, setExportando] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; tono: TonoAviso; clave: number } | null>(null);

  const mostrarAviso = (texto: string, tono: TonoAviso) => setAviso({ texto, tono, clave: Date.now() });

  // Exporta TODO lo que coincide con los filtros aplicados (no solo lo
  // cargado en pantalla), en páginas grandes y con un tope
  const exportar = async () => {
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

      descargarCsv(`bitacora-${hoyNegocio()}.csv`, [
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
      ]);
      mostrarAviso(
        recortada
          ? `Exportados los ${filas.length} movimientos más recientes`
          : `Exportado: ${filas.length} ${filas.length === 1 ? 'movimiento' : 'movimientos'}`,
        'exito'
      );
    } catch (e) {
      mostrarAviso(textoError(e), 'error');
    } finally {
      setExportando(false);
    }
  };

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Bitácora"
        subtitulo="Quién hizo cada cambio en el sistema y cuándo."
        acciones={
          <Boton
            variante="secundario"
            icono={Download}
            cargando={exportando}
            onClick={() => void exportar()}
          >
            Exportar CSV
          </Boton>
        }
      />

      <PanelBitacora bitacora={bitacora} />

      {aviso && (
        <Aviso key={aviso.clave} flotante tono={aviso.tono} autoCerrarMs={4000} alCerrar={() => setAviso(null)}>
          {aviso.texto}
        </Aviso>
      )}
    </div>
  );
};

export default Bitacora;
