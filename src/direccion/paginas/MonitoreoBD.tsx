import { useEffect, useState } from 'react';
import { Copy, Play, RefreshCw } from 'lucide-react';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import Aviso from '../../components/admin/Aviso';
import type { TonoAviso } from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import EstadoVacio from '../../components/admin/EstadoVacio';
import FranjaKpi from '../../components/admin/FranjaKpi';
import type { CifraKpi } from '../../components/admin/FranjaKpi';
import Insignia from '../../components/admin/Insignia';
import type { TonoInsignia } from '../../components/admin/Insignia';
import Pestanas, { PanelPestana } from '../../components/admin/Pestanas';
import type { OpcionPestana } from '../../components/admin/Pestanas';
import Segmentado from '../../components/admin/Segmentado';
import type { OpcionSegmentado } from '../../components/admin/Segmentado';
import { usePestanaUrl } from '../../components/admin/usePestanaUrl';
import { clasesTabla } from '../../components/admin/clasesTabla';
import { coloresGrafica } from '../../components/admin/coloresGrafica';
import ErrorConsulta from '../componentes/sistema/ErrorConsulta';
import { esObjeto, listaDe, mensajeDe, pedirJson, useConsulta } from '../componentes/sistema/consultaSistema';
import type { Cuerpo } from '../componentes/sistema/consultaSistema';

// Dirección → Sistema → Monitoreo BD (/direccion/monitoreo). Entregable
// escolar de rendimiento de PostgreSQL (esquema core): conexiones y consultas
// en curso (pg_stat_activity), estadísticas de tablas e índices, EXPLAIN
// ANALYZE de consultas SELECT y mantenimiento con VACUUM y ANALYZE. Cada
// pestaña pide sus datos al abrirse.

type Pestana = 'general' | 'conexiones' | 'tablas' | 'indices' | 'analizar' | 'mantenimiento';
const PESTANAS_VALIDAS: readonly Pestana[] = ['general', 'conexiones', 'tablas', 'indices', 'analizar', 'mantenimiento'];
const PESTANAS: readonly OpcionPestana<Pestana>[] = [
  { valor: 'general', etiqueta: 'General' },
  { valor: 'conexiones', etiqueta: 'Conexiones' },
  { valor: 'tablas', etiqueta: 'Tablas' },
  { valor: 'indices', etiqueta: 'Índices' },
  { valor: 'analizar', etiqueta: 'Analizar consulta' },
  { valor: 'mantenimiento', etiqueta: 'VACUUM y ANALYZE' },
];

const CADA_MS = 10000;

interface Resumen {
  tamano_bd: string;
  conexiones: { activas: number; inactivas: number; total: number };
  total_tablas: number;
  total_indices: number;
  top_tablas: { tabla: string; filas_estimadas: string }[];
  cache_hit_ratio: number;
}

interface ConsultaActiva {
  pid: number;
  usuario: string | null;
  estado: string | null;
  query: string | null;
  wait_event_type: string | null;
  wait_event: string | null;
  duracion_seg: number;
}

interface EstadisticaTabla {
  tabla: string;
  filas_vivas: string;
  filas_muertas: string;
  escaneos_seq: string;
  escaneos_idx: string;
  inserciones: string;
  actualizaciones: string;
  eliminaciones: string;
  tamano_total: string;
  tamano_bytes: string;
  pct_idx_uso: string;
}

interface TamanoTabla {
  tabla: string;
  tamano_total: string;
  bytes_total: string;
}

interface Indice {
  tabla: string;
  indice: string;
  escaneos: string;
  tuplas_leidas: string;
  tamano: string;
  es_unico: boolean;
  es_primary: boolean;
  definicion: string;
}

interface DatosIndices {
  indices: Indice[];
  sinUsar: number;
}

interface VacuumTabla {
  tabla: string;
  filas_vivas: string;
  filas_muertas: string;
  last_vacuum: string | null;
  last_autovacuum: string | null;
  last_analyze: string | null;
  last_autoanalyze: string | null;
  escaneos_seq: string;
  escaneos_idx: string;
  estado: 'ok' | 'atencion' | 'critico';
}

interface Ejemplo {
  nombre: string;
  query: string;
  descripcion: string;
}

interface ResultadoExplain {
  plan_texto: string[];
  tiempo_planificacion: number;
  tiempo_ejecucion: number;
  nodo_raiz: { tipo: string; filas_estimadas: number; filas_reales: number } | null;
}

const leerResumen = (cuerpo: Cuerpo): Resumen | null => (esObjeto(cuerpo.resumen) ? (cuerpo.resumen as unknown as Resumen) : null);
const leerConsultas = (cuerpo: Cuerpo) => listaDe<ConsultaActiva>(cuerpo, 'queries');
const leerTablas = (cuerpo: Cuerpo) => listaDe<EstadisticaTabla>(cuerpo, 'tablas');
const leerTamanos = (cuerpo: Cuerpo) => listaDe<TamanoTabla>(cuerpo, 'tablas');
const leerIndices = (cuerpo: Cuerpo): DatosIndices => ({
  indices: listaDe<Indice>(cuerpo, 'indices'),
  sinUsar: Number(cuerpo.indices_sin_usar) || 0,
});
const leerVacuum = (cuerpo: Cuerpo) => listaDe<VacuumTabla>(cuerpo, 'tablas');
const leerEjemplos = (cuerpo: Cuerpo) => listaDe<Ejemplo>(cuerpo, 'ejemplos');

const NUMERO = new Intl.NumberFormat('es-MX');
const MS = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const HORA = new Intl.DateTimeFormat('es-MX', { timeStyle: 'medium', timeZone: 'America/Mexico_City' });
const FECHA = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'America/Mexico_City' });

const entero = (texto: string | number | null | undefined): number => Number.parseInt(String(texto ?? 0), 10) || 0;
const cifra = (texto: string | number | null | undefined): string => NUMERO.format(entero(texto));
const fecha = (valor: string | null): string => (valor ? FECHA.format(new Date(valor)) : 'Nunca');

function duracion(segundos: number): string {
  if (segundos < 1) return 'menos de 1 s';
  if (segundos < 60) return `${segundos} s`;
  if (segundos < 3600) return `${Math.floor(segundos / 60)} min ${segundos % 60} s`;
  return `${Math.floor(segundos / 3600)} h ${Math.floor((segundos % 3600) / 60)} min`;
}

const ESTADOS_CONEXION: Record<string, { texto: string; tono: TonoInsignia }> = {
  active: { texto: 'Activa', tono: 'positivo' },
  idle: { texto: 'Inactiva', tono: 'neutro' },
  'idle in transaction': { texto: 'En transacción', tono: 'aviso' },
  'idle in transaction (aborted)': { texto: 'Transacción abortada', tono: 'peligro' },
};

type FiltroConexion = 'todas' | 'active' | 'idle' | 'idle in transaction';
const FILTROS_CONEXION: readonly OpcionSegmentado<FiltroConexion>[] = [
  { valor: 'todas', etiqueta: 'Todas' },
  { valor: 'active', etiqueta: 'Activas' },
  { valor: 'idle', etiqueta: 'Inactivas' },
  { valor: 'idle in transaction', etiqueta: 'En transacción' },
];

type OrdenTablas = 'tamano' | 'filas' | 'movimientos';
const ORDENES: readonly OpcionSegmentado<OrdenTablas>[] = [
  { valor: 'tamano', etiqueta: 'Tamaño' },
  { valor: 'filas', etiqueta: 'Filas' },
  { valor: 'movimientos', etiqueta: 'Movimientos' },
];

type FiltroIndice = 'todos' | 'sin_usar' | 'primarios' | 'unicos';

const ESTADOS_VACUUM: Record<VacuumTabla['estado'], { texto: string; tono: TonoInsignia }> = {
  ok: { texto: 'Bien', tono: 'positivo' },
  atencion: { texto: 'Atención', tono: 'aviso' },
  critico: { texto: 'Crítico', tono: 'peligro' },
};

const indiceSinUsar = (indice: Indice) => entero(indice.escaneos) === 0 && !indice.es_primary && !indice.es_unico;

/** Barras horizontales sencillas (serie principal en oliva, un solo eje) */
function Barras({ datos, unidad }: { datos: { etiqueta: string; valor: number; texto: string }[]; unidad: string }) {
  const maximo = Math.max(...datos.map((d) => d.valor), 1);
  return (
    <ul className="space-y-2.5" aria-label={unidad}>
      {datos.map((d) => (
        <li key={d.etiqueta} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3">
          <span className="truncate font-mono text-xs text-stone-600" title={d.etiqueta}>
            {d.etiqueta}
          </span>
          <span className="h-2 overflow-hidden rounded-full" style={{ backgroundColor: coloresGrafica.rejilla }} aria-hidden="true">
            <span
              className="block h-full rounded-full"
              style={{ width: `${Math.max((d.valor / maximo) * 100, 1)}%`, backgroundColor: coloresGrafica.principal }}
            />
          </span>
          <span className="text-right text-xs tabular-nums text-stone-700">{d.texto}</span>
        </li>
      ))}
    </ul>
  );
}

const Cargando = ({ texto }: { texto: string }) => (
  <p role="status" className="text-sm text-stone-500">
    {texto}
  </p>
);

export default function MonitoreoBD() {
  const [pestana, setPestana] = usePestanaUrl(PESTANAS_VALIDAS, 'general');
  const resumen = useConsulta('/api/monitoreo/resumen', leerResumen);
  const consultas = useConsulta(pestana === 'conexiones' ? '/api/monitoreo/queries-activas' : null, leerConsultas);
  const tablas = useConsulta(pestana === 'tablas' ? '/api/monitoreo/tablas' : null, leerTablas);
  const tamanos = useConsulta(pestana === 'tablas' ? '/api/monitoreo/tamanos' : null, leerTamanos);
  const indices = useConsulta(pestana === 'indices' ? '/api/monitoreo/indices' : null, leerIndices);
  const vacuum = useConsulta(pestana === 'mantenimiento' ? '/api/monitoreo/vacuum-status' : null, leerVacuum);
  const ejemplos = useConsulta(pestana === 'analizar' ? '/api/monitoreo/queries-ejemplo' : null, leerEjemplos);

  const [automatico, setAutomatico] = useState(false);
  const [actualizado, setActualizado] = useState<Date | null>(null);
  const [filtroConexion, setFiltroConexion] = useState<FiltroConexion>('todas');
  const [orden, setOrden] = useState<OrdenTablas>('tamano');
  const [filtroIndice, setFiltroIndice] = useState<FiltroIndice>('todos');

  const [consulta, setConsulta] = useState('');
  const [analizando, setAnalizando] = useState(false);
  const [explain, setExplain] = useState<ResultadoExplain | null>(null);
  const [errorExplain, setErrorExplain] = useState<string | null>(null);

  /** Tabla en mantenimiento ('*' = todas) y la operación */
  const [mantenimiento, setMantenimiento] = useState<{ tabla: string; accion: 'vacuum' | 'analyze' } | null>(null);
  const [toast, setToast] = useState<{ id: number; tono: TonoAviso; texto: string } | null>(null);

  const avisar = (tono: TonoAviso, texto: string) => setToast({ id: Date.now(), tono, texto });

  const { datos: datosResumen, recargar: recargarResumen } = resumen;
  const recargarConsultas = consultas.recargar;

  // Hora de la última lectura del resumen
  useEffect(() => {
    if (datosResumen) setActualizado(new Date());
  }, [datosResumen]);

  // Actualización automática: el resumen y, si están a la vista, las conexiones
  useEffect(() => {
    if (!automatico) return;
    const intervalo = window.setInterval(() => {
      recargarResumen();
      if (pestana === 'conexiones') recargarConsultas();
    }, CADA_MS);
    return () => window.clearInterval(intervalo);
  }, [automatico, pestana, recargarResumen, recargarConsultas]);

  const copiar = (texto: string) => {
    navigator.clipboard.writeText(texto).then(
      () => avisar('exito', 'Copiado al portapapeles.'),
      () => avisar('error', 'No se pudo copiar.'),
    );
  };

  const analizar = async () => {
    const texto = consulta.trim();
    if (!texto) return;
    setAnalizando(true);
    setExplain(null);
    setErrorExplain(null);
    try {
      const cuerpo = await pedirJson('/api/monitoreo/explain', { method: 'POST', body: JSON.stringify({ query: texto }) });
      setExplain(esObjeto(cuerpo.resultado) ? (cuerpo.resultado as unknown as ResultadoExplain) : null);
    } catch (error) {
      setErrorExplain(mensajeDe(error));
    } finally {
      setAnalizando(false);
    }
  };

  const mantener = async (accion: 'vacuum' | 'analyze', tabla?: string) => {
    setMantenimiento({ tabla: tabla ?? '*', accion });
    try {
      const cuerpo = await pedirJson(`/api/monitoreo/${accion}`, { method: 'POST', body: JSON.stringify({ tabla: tabla ?? null }) });
      avisar('exito', typeof cuerpo.message === 'string' ? cuerpo.message : 'Listo.');
      vacuum.recargar();
    } catch (error) {
      avisar('error', mensajeDe(error));
    } finally {
      setMantenimiento(null);
    }
  };

  const enMantenimiento = (accion: 'vacuum' | 'analyze', tabla: string) =>
    mantenimiento?.accion === accion && mantenimiento.tabla === tabla;

  // ── Datos derivados ──

  const cifrasGenerales: CifraKpi[] = datosResumen
    ? [
        { etiqueta: 'Tamaño de la base', valor: datosResumen.tamano_bd },
        {
          etiqueta: 'Conexiones activas',
          valor: `${cifra(datosResumen.conexiones.activas)} de ${cifra(datosResumen.conexiones.total)}`,
          nota: `${cifra(datosResumen.conexiones.inactivas)} inactivas`,
        },
        { etiqueta: 'Tablas', valor: cifra(datosResumen.total_tablas) },
        { etiqueta: 'Índices', valor: cifra(datosResumen.total_indices) },
        {
          etiqueta: 'Lecturas desde memoria',
          valor: `${Number(datosResumen.cache_hit_ratio)} %`,
          nota: Number(datosResumen.cache_hit_ratio) >= 90 ? 'Bien: casi todo se lee sin ir al disco' : 'Bajo: conviene revisarlo',
        },
      ]
    : [];

  const conexionesVisibles = (consultas.datos ?? []).filter((c) => filtroConexion === 'todas' || c.estado === filtroConexion);

  const tablasOrdenadas = [...(tablas.datos ?? [])].sort((a, b) => {
    if (orden === 'tamano') return entero(b.tamano_bytes) - entero(a.tamano_bytes);
    if (orden === 'filas') return entero(b.filas_vivas) - entero(a.filas_vivas);
    const movimientos = (t: EstadisticaTabla) => entero(t.inserciones) + entero(t.actualizaciones) + entero(t.eliminaciones);
    return movimientos(b) - movimientos(a);
  });

  const listaIndices = indices.datos?.indices ?? [];
  const sinUsar = indices.datos?.sinUsar ?? 0;
  const indicesVisibles = listaIndices.filter((indice) => {
    if (filtroIndice === 'sin_usar') return indiceSinUsar(indice);
    if (filtroIndice === 'primarios') return indice.es_primary;
    if (filtroIndice === 'unicos') return indice.es_unico;
    return true;
  });
  const filtrosIndice: readonly OpcionSegmentado<FiltroIndice>[] = [
    { valor: 'todos', etiqueta: `Todos (${NUMERO.format(listaIndices.length)})` },
    { valor: 'sin_usar', etiqueta: `Sin usar (${NUMERO.format(sinUsar)})` },
    { valor: 'primarios', etiqueta: 'Llave primaria' },
    { valor: 'unicos', etiqueta: 'Únicos' },
  ];

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Monitoreo de la base de datos"
        subtitulo={
          <>
            Rendimiento de PostgreSQL en Neon, esquema core.
            {actualizado && <> Leído a las {HORA.format(actualizado)}</>}
          </>
        }
        acciones={
          <>
            <button
              type="button"
              onClick={() => setAutomatico((activo) => !activo)}
              aria-pressed={automatico}
              className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-acento/40 ${
                automatico ? 'border-acento/30 bg-acento/10 text-acento' : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              {automatico ? 'Se actualiza cada 10 s' : 'Actualizar cada 10 s'}
            </button>
            <Boton variante="secundario" icono={RefreshCw} onClick={recargarResumen} cargando={resumen.cargando}>
              Actualizar
            </Boton>
          </>
        }
      />

      <div>
        <Pestanas pestanas={PESTANAS} valor={pestana} alCambiar={setPestana} etiqueta="Secciones del monitoreo" idBase="monitoreo-bd" />
        <PanelPestana idBase="monitoreo-bd" valor={pestana} className="space-y-6 pt-6">
          {pestana === 'general' && (
            <>
              <ErrorConsulta titulo="No se pudo leer el resumen de rendimiento" consulta={resumen} />
              {(datosResumen || resumen.cargando) && (
                <FranjaKpi cifras={cifrasGenerales} cargando={!datosResumen} celdasCargando={5} etiqueta="Resumen de rendimiento" />
              )}
              {datosResumen && (
                <section aria-labelledby="titulo-top" className="tarjeta-admin p-5">
                  <h2 id="titulo-top" className="mb-4 text-[15px] font-semibold text-stone-900">
                    Tablas con más filas
                  </h2>
                  {datosResumen.top_tablas.length > 0 ? (
                    <Barras
                      unidad="Filas estimadas por tabla"
                      datos={datosResumen.top_tablas.map((t) => ({
                        etiqueta: t.tabla,
                        valor: entero(t.filas_estimadas),
                        texto: `${cifra(t.filas_estimadas)} filas`,
                      }))}
                    />
                  ) : (
                    <p className="text-sm text-stone-500">Sin datos.</p>
                  )}
                </section>
              )}
            </>
          )}

          {pestana === 'conexiones' && (
            <section aria-labelledby="titulo-conexiones" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="titulo-conexiones" className="text-[15px] font-semibold text-stone-900">
                  Conexiones y consultas en curso
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <Segmentado opciones={FILTROS_CONEXION} valor={filtroConexion} alCambiar={setFiltroConexion} etiqueta="Filtrar conexiones por estado" />
                  <Boton variante="secundario" icono={RefreshCw} onClick={recargarConsultas} cargando={consultas.cargando}>
                    Actualizar
                  </Boton>
                </div>
              </div>
              <ErrorConsulta titulo="No se pudieron leer las conexiones" consulta={consultas} />
              {consultas.cargando && !consultas.datos && <Cargando texto="Cargando conexiones…" />}
              {consultas.datos && conexionesVisibles.length === 0 && (
                <div className="tarjeta-admin">
                  <EstadoVacio titulo="No hay conexiones con ese estado" />
                </div>
              )}
              {conexionesVisibles.length > 0 && (
                <div className={clasesTabla.contenedor}>
                  <table className={clasesTabla.tabla}>
                    <thead className={clasesTabla.cabecera}>
                      <tr>
                        <th scope="col" className={clasesTabla.thNumero}>PID</th>
                        <th scope="col" className={clasesTabla.th}>Estado</th>
                        <th scope="col" className={clasesTabla.th}>Usuario</th>
                        <th scope="col" className={clasesTabla.th}>Duración</th>
                        <th scope="col" className={clasesTabla.th}>Esperando</th>
                        <th scope="col" className={clasesTabla.th}>Consulta</th>
                      </tr>
                    </thead>
                    <tbody className={clasesTabla.cuerpo}>
                      {conexionesVisibles.map((c) => {
                        const estado = (c.estado && ESTADOS_CONEXION[c.estado]) || { texto: c.estado ?? 'Sin estado', tono: 'neutro' as const };
                        const lenta = c.estado === 'active' && c.duracion_seg > 30;
                        return (
                          <tr key={c.pid} className={clasesTabla.fila}>
                            <td className={clasesTabla.tdNumero}>{c.pid}</td>
                            <td className={clasesTabla.td}>
                              <Insignia tono={estado.tono}>{estado.texto}</Insignia>
                            </td>
                            <td className={clasesTabla.td}>{c.usuario || '—'}</td>
                            <td className={`${clasesTabla.td} whitespace-nowrap tabular-nums ${lenta ? 'font-medium text-red-700' : ''}`}>
                              {c.estado === 'active' ? duracion(c.duracion_seg) : '—'}
                            </td>
                            <td className={`${clasesTabla.td} text-xs`}>{c.wait_event_type ? `${c.wait_event_type}: ${c.wait_event}` : '—'}</td>
                            <td className={clasesTabla.td}>
                              {c.query ? (
                                <div className="flex max-w-md items-center gap-2">
                                  <code className="block min-w-0 flex-1 truncate rounded bg-stone-50 px-2 py-1 font-mono text-xs text-stone-700" title={c.query}>
                                    {c.query}
                                  </code>
                                  <button
                                    type="button"
                                    onClick={() => copiar(c.query ?? '')}
                                    aria-label="Copiar la consulta"
                                    title="Copiar"
                                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                                  >
                                    <Copy size={14} aria-hidden="true" />
                                  </button>
                                </div>
                              ) : (
                                '—'
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {pestana === 'tablas' && (
            <>
              <section aria-labelledby="titulo-tablas" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 id="titulo-tablas" className="text-[15px] font-semibold text-stone-900">
                    Estadísticas por tabla
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <Segmentado opciones={ORDENES} valor={orden} alCambiar={setOrden} etiqueta="Ordenar tablas por" />
                    <Boton
                      variante="secundario"
                      icono={RefreshCw}
                      onClick={() => {
                        tablas.recargar();
                        tamanos.recargar();
                      }}
                      cargando={tablas.cargando}
                    >
                      Actualizar
                    </Boton>
                  </div>
                </div>
                <ErrorConsulta titulo="No se pudieron leer las tablas" consulta={tablas} />
                {tablas.cargando && !tablas.datos && <Cargando texto="Cargando tablas…" />}
                {tablas.datos && tablas.datos.length === 0 && (
                  <div className="tarjeta-admin">
                    <EstadoVacio titulo="Sin tablas" />
                  </div>
                )}
                {tablasOrdenadas.length > 0 && (
                  <div className={clasesTabla.contenedor}>
                    <table className={clasesTabla.tabla}>
                      <thead className={clasesTabla.cabecera}>
                        <tr>
                          <th scope="col" className={clasesTabla.th}>Tabla</th>
                          <th scope="col" className={clasesTabla.thNumero}>Tamaño</th>
                          <th scope="col" className={clasesTabla.thNumero}>Filas</th>
                          <th scope="col" className={clasesTabla.thNumero}>Filas muertas</th>
                          <th scope="col" className={clasesTabla.thNumero}>Lecturas completas</th>
                          <th scope="col" className={clasesTabla.thNumero}>Lecturas por índice</th>
                          <th scope="col" className={clasesTabla.thNumero}>% por índice</th>
                          <th scope="col" className={clasesTabla.thNumero}>Altas</th>
                          <th scope="col" className={clasesTabla.thNumero}>Cambios</th>
                          <th scope="col" className={clasesTabla.thNumero}>Bajas</th>
                        </tr>
                      </thead>
                      <tbody className={clasesTabla.cuerpo}>
                        {tablasOrdenadas.map((t) => {
                          const porIndice = Number.parseFloat(t.pct_idx_uso) || 0;
                          return (
                            <tr key={t.tabla} className={clasesTabla.fila}>
                              <td className={`${clasesTabla.tdPrincipal} font-mono text-xs`}>{t.tabla}</td>
                              <td className={clasesTabla.tdNumero}>{t.tamano_total}</td>
                              <td className={clasesTabla.tdNumero}>{cifra(t.filas_vivas)}</td>
                              <td className={`${clasesTabla.tdNumero} ${entero(t.filas_muertas) > 100 ? 'font-medium text-amber-800' : ''}`}>
                                {cifra(t.filas_muertas)}
                              </td>
                              <td className={clasesTabla.tdNumero}>{cifra(t.escaneos_seq)}</td>
                              <td className={clasesTabla.tdNumero}>{cifra(t.escaneos_idx)}</td>
                              <td className={clasesTabla.tdNumero}>{porIndice > 0 ? `${porIndice} %` : '—'}</td>
                              <td className={clasesTabla.tdNumero}>{cifra(t.inserciones)}</td>
                              <td className={clasesTabla.tdNumero}>{cifra(t.actualizaciones)}</td>
                              <td className={clasesTabla.tdNumero}>{cifra(t.eliminaciones)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <ErrorConsulta titulo="No se pudo leer el espacio por tabla" consulta={tamanos} />
              {tamanos.datos && tamanos.datos.length > 0 && (
                <section aria-labelledby="titulo-espacio" className="tarjeta-admin p-5">
                  <h2 id="titulo-espacio" className="mb-4 text-[15px] font-semibold text-stone-900">
                    Espacio por tabla
                  </h2>
                  <Barras
                    unidad="Espacio ocupado por tabla"
                    datos={tamanos.datos.slice(0, 12).map((t) => ({ etiqueta: t.tabla, valor: entero(t.bytes_total), texto: t.tamano_total }))}
                  />
                </section>
              )}
            </>
          )}

          {pestana === 'indices' && (
            <section aria-labelledby="titulo-indices" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="titulo-indices" className="text-[15px] font-semibold text-stone-900">
                  Índices
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <Segmentado opciones={filtrosIndice} valor={filtroIndice} alCambiar={setFiltroIndice} etiqueta="Filtrar índices" />
                  <Boton variante="secundario" icono={RefreshCw} onClick={indices.recargar} cargando={indices.cargando}>
                    Actualizar
                  </Boton>
                </div>
              </div>
              <ErrorConsulta titulo="No se pudieron leer los índices" consulta={indices} />
              {sinUsar > 0 && filtroIndice === 'todos' && (
                <Aviso tono="aviso" titulo={sinUsar === 1 ? '1 índice sin usar' : `${NUMERO.format(sinUsar)} índices sin usar`}>
                  Ocupan espacio y hacen más lentas las escrituras sin acelerar ninguna consulta.
                </Aviso>
              )}
              {indices.cargando && !indices.datos && <Cargando texto="Cargando índices…" />}
              {indices.datos && indicesVisibles.length === 0 && (
                <div className="tarjeta-admin">
                  <EstadoVacio titulo="No hay índices con ese filtro" />
                </div>
              )}
              {indicesVisibles.length > 0 && (
                <div className={clasesTabla.contenedor}>
                  <table className={clasesTabla.tabla}>
                    <thead className={clasesTabla.cabecera}>
                      <tr>
                        <th scope="col" className={clasesTabla.th}>Índice</th>
                        <th scope="col" className={clasesTabla.th}>Tabla</th>
                        <th scope="col" className={clasesTabla.th}>Tipo</th>
                        <th scope="col" className={clasesTabla.thNumero}>Usos</th>
                        <th scope="col" className={clasesTabla.thNumero}>Filas leídas</th>
                        <th scope="col" className={clasesTabla.thNumero}>Tamaño</th>
                      </tr>
                    </thead>
                    <tbody className={clasesTabla.cuerpo}>
                      {indicesVisibles.map((indice) => {
                        let tipo: { texto: string; tono: TonoInsignia } = { texto: 'Normal', tono: 'neutro' };
                        if (indice.es_primary) tipo = { texto: 'Llave primaria', tono: 'neutro' };
                        else if (indice.es_unico) tipo = { texto: 'Único', tono: 'neutro' };
                        else if (indiceSinUsar(indice)) tipo = { texto: 'Sin usar', tono: 'aviso' };
                        return (
                          <tr key={indice.indice} className={clasesTabla.fila}>
                            <td className={clasesTabla.td}>
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-xs text-stone-800">{indice.indice}</span>
                                <button
                                  type="button"
                                  onClick={() => copiar(indice.definicion)}
                                  aria-label={`Copiar la definición de ${indice.indice}`}
                                  title="Copiar la definición"
                                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                                >
                                  <Copy size={14} aria-hidden="true" />
                                </button>
                              </div>
                            </td>
                            <td className={`${clasesTabla.td} font-mono text-xs`}>{indice.tabla}</td>
                            <td className={clasesTabla.td}>
                              <Insignia tono={tipo.tono}>{tipo.texto}</Insignia>
                            </td>
                            <td className={clasesTabla.tdNumero}>{cifra(indice.escaneos)}</td>
                            <td className={clasesTabla.tdNumero}>{cifra(indice.tuplas_leidas)}</td>
                            <td className={clasesTabla.tdNumero}>{indice.tamano}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {pestana === 'analizar' && (
            <>
              <section aria-labelledby="titulo-analizar" className="tarjeta-admin space-y-4 p-5">
                <div>
                  <h2 id="titulo-analizar" className="text-[15px] font-semibold text-stone-900">
                    Analizar una consulta (EXPLAIN ANALYZE)
                  </h2>
                  <p className="mt-1 text-sm text-stone-500">
                    Muestra cómo PostgreSQL resuelve una consulta y cuánto tarda. Solo se aceptan consultas SELECT: el servidor
                    rechaza cualquier escritura. La consulta se ejecuta de verdad para medir su tiempo.
                  </p>
                </div>

                <ErrorConsulta titulo="No se pudieron cargar los ejemplos" consulta={ejemplos} />
                {ejemplos.datos && ejemplos.datos.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm text-stone-500">Ejemplos:</span>
                    {ejemplos.datos.map((ejemplo) => (
                      <Boton
                        key={ejemplo.nombre}
                        variante="secundario"
                        title={ejemplo.descripcion}
                        onClick={() => {
                          setConsulta(ejemplo.query);
                          setExplain(null);
                          setErrorExplain(null);
                        }}
                      >
                        {ejemplo.nombre}
                      </Boton>
                    ))}
                  </div>
                )}

                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-stone-700">Consulta SELECT</span>
                  <textarea
                    value={consulta}
                    onChange={(e) => setConsulta(e.target.value)}
                    rows={5}
                    spellCheck={false}
                    placeholder="SELECT nombre, precio_chico FROM core.tblproductos WHERE activo = true"
                    className="w-full resize-y rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-sm text-stone-800 placeholder:text-stone-400 focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/20"
                  />
                </label>

                <div className="flex flex-wrap justify-end gap-2">
                  {consulta && (
                    <Boton
                      variante="secundario"
                      onClick={() => {
                        setConsulta('');
                        setExplain(null);
                        setErrorExplain(null);
                      }}
                    >
                      Limpiar
                    </Boton>
                  )}
                  <Boton icono={Play} onClick={() => void analizar()} cargando={analizando} disabled={!consulta.trim()}>
                    Analizar
                  </Boton>
                </div>

                {errorExplain && (
                  <Aviso tono="error" titulo="No se pudo analizar la consulta">
                    {errorExplain}
                  </Aviso>
                )}
              </section>

              {explain && (
                <>
                  <FranjaKpi
                    etiqueta="Resultado del análisis"
                    cifras={[
                      { etiqueta: 'Planificación', valor: `${MS.format(explain.tiempo_planificacion)} ms` },
                      { etiqueta: 'Ejecución', valor: `${MS.format(explain.tiempo_ejecucion)} ms` },
                      ...(explain.nodo_raiz
                        ? [
                            { etiqueta: 'Primer paso del plan', valor: explain.nodo_raiz.tipo },
                            {
                              etiqueta: 'Filas devueltas',
                              valor: NUMERO.format(explain.nodo_raiz.filas_reales),
                              nota: `Estimadas: ${NUMERO.format(explain.nodo_raiz.filas_estimadas)}`,
                            },
                          ]
                        : []),
                    ]}
                  />
                  <section aria-labelledby="titulo-plan" className="tarjeta-admin p-5">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <h2 id="titulo-plan" className="text-[15px] font-semibold text-stone-900">
                        Plan de ejecución
                      </h2>
                      <Boton variante="secundario" icono={Copy} onClick={() => copiar(explain.plan_texto.join('\n'))}>
                        Copiar
                      </Boton>
                    </div>
                    <pre className="overflow-x-auto rounded-lg border border-stone-200 bg-stone-50 p-4 font-mono text-xs leading-relaxed text-stone-800">
                      {explain.plan_texto.join('\n')}
                    </pre>
                  </section>
                </>
              )}
            </>
          )}

          {pestana === 'mantenimiento' && (
            <>
              <section aria-labelledby="titulo-que-es" className="tarjeta-admin grid gap-5 p-5 md:grid-cols-2">
                <h2 id="titulo-que-es" className="sr-only">
                  Qué hacen VACUUM y ANALYZE
                </h2>
                <div>
                  <h3 className="text-sm font-semibold text-stone-900">VACUUM</h3>
                  <p className="mt-1 text-sm text-stone-700">
                    Recupera el espacio de las filas borradas o cambiadas, que PostgreSQL no reutiliza solo. Mantiene la base ágil y evita
                    el agotamiento de identificadores de transacción.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-stone-900">ANALYZE</h3>
                  <p className="mt-1 text-sm text-stone-700">
                    Actualiza las estadísticas con las que PostgreSQL decide cómo resolver cada consulta. Con estadísticas al día elige
                    caminos más rápidos.
                  </p>
                </div>
              </section>

              <section aria-labelledby="titulo-estado-tablas" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 id="titulo-estado-tablas" className="text-[15px] font-semibold text-stone-900">
                    Estado de las tablas
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    <Boton variante="secundario" onClick={() => void mantener('vacuum')} cargando={enMantenimiento('vacuum', '*')} disabled={mantenimiento !== null}>
                      VACUUM a todas
                    </Boton>
                    <Boton variante="secundario" onClick={() => void mantener('analyze')} cargando={enMantenimiento('analyze', '*')} disabled={mantenimiento !== null}>
                      ANALYZE a todas
                    </Boton>
                    <Boton variante="secundario" icono={RefreshCw} onClick={vacuum.recargar} cargando={vacuum.cargando} aria-label="Actualizar" title="Actualizar" />
                  </div>
                </div>
                <ErrorConsulta titulo="No se pudo leer el estado de las tablas" consulta={vacuum} />
                {vacuum.cargando && !vacuum.datos && <Cargando texto="Cargando el estado de las tablas…" />}
                {vacuum.datos && vacuum.datos.length === 0 && (
                  <div className="tarjeta-admin">
                    <EstadoVacio titulo="Sin datos de mantenimiento" />
                  </div>
                )}
                {vacuum.datos && vacuum.datos.length > 0 && (
                  <div className={clasesTabla.contenedor}>
                    <table className={clasesTabla.tabla}>
                      <thead className={clasesTabla.cabecera}>
                        <tr>
                          <th scope="col" className={clasesTabla.th}>Tabla</th>
                          <th scope="col" className={clasesTabla.thNumero}>Filas</th>
                          <th scope="col" className={clasesTabla.thNumero}>Filas muertas</th>
                          <th scope="col" className={clasesTabla.th}>Estado</th>
                          <th scope="col" className={clasesTabla.th}>Último VACUUM</th>
                          <th scope="col" className={clasesTabla.th}>Último ANALYZE</th>
                          <th scope="col" className={clasesTabla.thNumero}>Completas / por índice</th>
                          <th scope="col" className={clasesTabla.thNumero}>
                            <span className="sr-only">Acciones</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody className={clasesTabla.cuerpo}>
                        {vacuum.datos.map((t) => {
                          const estado = ESTADOS_VACUUM[t.estado] ?? ESTADOS_VACUUM.ok;
                          return (
                            <tr key={t.tabla} className={clasesTabla.fila}>
                              <td className={`${clasesTabla.tdPrincipal} font-mono text-xs`}>{t.tabla}</td>
                              <td className={clasesTabla.tdNumero}>{cifra(t.filas_vivas)}</td>
                              <td className={clasesTabla.tdNumero}>{cifra(t.filas_muertas)}</td>
                              <td className={clasesTabla.td}>
                                <Insignia tono={estado.tono}>{estado.texto}</Insignia>
                              </td>
                              <td className={`${clasesTabla.td} whitespace-nowrap`}>{fecha(t.last_vacuum || t.last_autovacuum)}</td>
                              <td className={`${clasesTabla.td} whitespace-nowrap`}>{fecha(t.last_analyze || t.last_autoanalyze)}</td>
                              <td className={clasesTabla.tdNumero}>
                                {cifra(t.escaneos_seq)} / {cifra(t.escaneos_idx)}
                              </td>
                              <td className="px-4 py-2">
                                <div className="flex justify-end gap-2">
                                  <Boton
                                    variante="secundario"
                                    onClick={() => void mantener('vacuum', t.tabla)}
                                    cargando={enMantenimiento('vacuum', t.tabla)}
                                    disabled={mantenimiento !== null}
                                    aria-label={`VACUUM a ${t.tabla}`}
                                  >
                                    VACUUM
                                  </Boton>
                                  <Boton
                                    variante="secundario"
                                    onClick={() => void mantener('analyze', t.tabla)}
                                    cargando={enMantenimiento('analyze', t.tabla)}
                                    disabled={mantenimiento !== null}
                                    aria-label={`ANALYZE a ${t.tabla}`}
                                  >
                                    ANALYZE
                                  </Boton>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </PanelPestana>
      </div>

      {toast && (
        <Aviso key={toast.id} tono={toast.tono} flotante autoCerrarMs={5000} alCerrar={() => setToast(null)}>
          {toast.texto}
        </Aviso>
      )}
    </div>
  );
}
