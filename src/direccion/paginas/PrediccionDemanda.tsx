import { useState, useEffect, useCallback, useMemo, useRef, useId } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, RefreshCw, Star } from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceDot,
} from 'recharts';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import Pestanas, { PanelPestana } from '../../components/admin/Pestanas';
import { usePestanaUrl } from '../../components/admin/usePestanaUrl';
import Segmentado, { type OpcionSegmentado } from '../../components/admin/Segmentado';
import FranjaKpi, { type CifraKpi } from '../../components/admin/FranjaKpi';
import Boton from '../../components/admin/Boton';
import Insignia from '../../components/admin/Insignia';
import EstadoVacio from '../../components/admin/EstadoVacio';
import Aviso from '../../components/admin/Aviso';
import { coloresGrafica } from '../../components/admin/coloresGrafica';
import { useAreaPersonal } from '../../Empleado/turno/turno';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface DiaDemanda {
  fecha: string;
  unidades: number;
  festivo: number;
  nombre_festivo: string | null;
  color_festivo: string | null;
  prox_festivo: string | null;
  dias_festivo: number;
}

interface FechaEspecial {
  id: number;
  fecha: string;
  nombre: string;
  color: string | null;
  dias_anticipacion: number;
}

interface ProductoDemanda {
  producto_id: number;
  nombre: string;
  categoria: string;
  stock_online: number;
  unidades: number;
}

interface CategoriaDemanda {
  nombre: string;
  unidades: number;
}

interface Horizonte {
  fuera: boolean;
  dias: number;
  rango: { desde: string; hasta: string };
}

interface DetalleDia {
  fecha: string;
  total_unidades: number;
  productos: ProductoDemanda[];
  categorias: CategoriaDemanda[];
  variables: {
    festivo: number;
    nombre_festivo: string | null;
    prox_festivo: string | null;
    dias_festivo: number;
    festivo_pasado: string | null;
    dias_desde: number;
  };
}

interface RespuestaApi {
  success: boolean;
  message?: string;
}

interface RespuestaMes extends RespuestaApi {
  dias?: DiaDemanda[];
  horizonte?: Horizonte | null;
}

interface RespuestaFechas extends RespuestaApi {
  fechas?: FechaEspecial[];
}

type RespuestaDia = RespuestaApi & Partial<DetalleDia>;

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

// Colores que se guardan con cada festividad (son dato del calendario, no
// decoración del panel): tonos del negocio con su nombre para el lector de pantalla
const COLORES_FESTIVIDAD = [
  { valor: '#8B5E3C', nombre: 'Café' },
  { valor: '#C9A227', nombre: 'Dorado' },
  { valor: '#B3352E', nombre: 'Rojo' },
  { valor: '#6B7C3E', nombre: 'Oliva' },
  { valor: '#D4A574', nombre: 'Miel' },
  { valor: '#D06A88', nombre: 'Rosa' },
  { valor: '#4E9AC7', nombre: 'Azul' },
  { valor: '#4E7A8C', nombre: 'Azul petróleo' },
] as const;

// Intensidad del calendario de demanda: cinco tonos de oliva, de menos a más.
// Tope en oliva-400 con texto oscuro: un mes parejo no se vuelve un bloque pesado
const NIVELES_DEMANDA = [
  'bg-oliva-50 text-stone-900',
  'bg-oliva-100 text-stone-900',
  'bg-oliva-200 text-stone-900',
  'bg-oliva-300 text-stone-900',
  'bg-oliva-400 text-stone-900',
] as const;

/** ¿El color de la festividad es claro? Entonces el número del día va oscuro para que se lea */
const esColorClaro = (hex: string): boolean => {
  const coincide = /^#([0-9a-f]{6})/i.exec(hex);
  if (!coincide) return false;
  const n = parseInt(coincide[1], 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 150;
};

const PESTANAS = ['demanda', 'fechas'] as const;

type VistaDetalle = 'producto' | 'categoria';
const VISTAS: readonly OpcionSegmentado<VistaDetalle>[] = [
  { valor: 'producto', etiqueta: 'Por producto' },
  { valor: 'categoria', etiqueta: 'Por categoría' },
];

const token = () => localStorage.getItem('pierreposteria_token');
const authHeaders = () => ({ 'Authorization': `Bearer ${token()}`, 'Content-Type': 'application/json' });

const isoDe = (anio: number, mes: number, dia: number) =>
  `${anio}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

const textoFecha = (iso: string) => {
  const t = new Date(`${iso}T12:00:00`).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

const numero = (n: number) => n.toLocaleString('es-MX');

const MS_DIA = 86400000;
const diasEntre = (desde: string, hasta: string) =>
  Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / MS_DIA);

/** Lee el JSON de la respuesta; si no lo es, null */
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

interface Toast {
  id: number;
  texto: string;
  tono: 'exito' | 'error';
}

const PrediccionDemanda = () => {
  const hoy = new Date();
  // En gerencia no hay pestaña «Fechas especiales»: su POST y su DELETE son solo de dirección
  const enGerencia = useAreaPersonal() === '/gerencia';
  const [pestanaUrl, setPestana] = usePestanaUrl(PESTANAS, 'demanda');
  const pestana = enGerencia ? 'demanda' : pestanaUrl;
  const idPestanas = useId();
  const idNombre = useId();
  const idAnticipacion = useId();
  const [anio, setAnio] = useState(hoy.getFullYear());
  const [mes, setMes] = useState(hoy.getMonth());

  const [dias, setDias] = useState<DiaDemanda[]>([]);
  const [horizonte, setHorizonte] = useState<Horizonte | null>(null);
  const [festivos, setFestivos] = useState<FechaEspecial[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [detalle, setDetalle] = useState<DetalleDia | null>(null);
  const [diaActivo, setDiaActivo] = useState<string | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorDetalle, setErrorDetalle] = useState<string | null>(null);
  const [vista, setVista] = useState<VistaDetalle>('producto');
  // El último día pedido: una respuesta que llega tarde de otro día se descarta
  const diaPedido = useRef<string | null>(null);

  // Edición de festividades
  const [seleccion, setSeleccion] = useState<Set<string>>(new Set());
  const [nombreFestivo, setNombreFestivo] = useState('');
  const [colorFestivo, setColorFestivo] = useState<string>(COLORES_FESTIVIDAD[0].valor);
  const [anticipacion, setAnticipacion] = useState(3);
  const [guardando, setGuardando] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);

  const mostrarToast = (texto: string, tono: Toast['tono']) => setToast({ id: Date.now(), texto, tono });

  const cargarMes = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCargando(true);
      setError(null);
    }
    try {
      const [resDemanda, resFechas] = await Promise.all([
        fetch(`${API_URL}/api/demanda/mes?anio=${anio}&mes=${mes + 1}`, { headers: authHeaders() }),
        fetch(`${API_URL}/api/fechas-especiales`, { headers: authHeaders() }),
      ]);
      const [demanda, fechas] = await Promise.all([leerJson<RespuestaMes>(resDemanda), leerJson<RespuestaFechas>(resFechas)]);
      if (!resDemanda.ok || !demanda?.success || !demanda.dias) throw new Error(demanda?.message || 'No se pudo calcular la demanda del mes.');
      if (!resFechas.ok || !fechas?.success || !fechas.fechas) throw new Error(fechas?.message || 'No se pudieron cargar las fechas especiales.');
      setDias(demanda.dias);
      setHorizonte(demanda.horizonte ?? null);
      setFestivos(fechas.fechas);
      setError(null);
    } catch (e) {
      setError(textoError(e));
    } finally {
      if (!silencioso) setCargando(false);
    }
  }, [anio, mes]);

  useEffect(() => { cargarMes(); }, [cargarMes]);

  const abrirDia = async (iso: string) => {
    diaPedido.current = iso;
    setDiaActivo(iso);
    setCargandoDetalle(true);
    setErrorDetalle(null);
    try {
      const res = await fetch(`${API_URL}/api/demanda/dia?fecha=${iso}&limite=20`, { headers: authHeaders() });
      const data = await leerJson<RespuestaDia>(res);
      if (!res.ok || !data?.success || !data.fecha || !data.variables) throw new Error(data?.message || 'No se pudo calcular ese día.');
      if (diaPedido.current !== iso) return;
      setDetalle({
        fecha: data.fecha,
        total_unidades: data.total_unidades ?? 0,
        productos: data.productos ?? [],
        categorias: data.categorias ?? [],
        variables: data.variables,
      });
    } catch (e) {
      if (diaPedido.current === iso) setErrorDetalle(textoError(e));
    } finally {
      if (diaPedido.current === iso) setCargandoDetalle(false);
    }
  };

  const cambiarMes = (delta: number) => {
    const d = new Date(anio, mes + delta, 1);
    setAnio(d.getFullYear());
    setMes(d.getMonth());
    setSeleccion(new Set());
  };

  const cambiarPestana = (nueva: (typeof PESTANAS)[number]) => {
    setPestana(nueva);
    setSeleccion(new Set());
  };

  const alternarSeleccion = (iso: string) => {
    setSeleccion(prev => {
      const nuevo = new Set(prev);
      if (nuevo.has(iso)) nuevo.delete(iso); else nuevo.add(iso);
      return nuevo;
    });
  };

  const guardarFestividad = async () => {
    if (seleccion.size === 0) { mostrarToast('Selecciona al menos un día en el calendario.', 'error'); return; }
    if (nombreFestivo.trim().length < 2) { mostrarToast('Escribe el nombre de la festividad.', 'error'); return; }
    setGuardando(true);
    try {
      const res = await fetch(`${API_URL}/api/fechas-especiales`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ fechas: [...seleccion], nombre: nombreFestivo.trim(), color: colorFestivo, dias_anticipacion: anticipacion }),
      });
      const data = await leerJson<RespuestaApi>(res);
      if (!res.ok || !data?.success) throw new Error(data?.message || 'No se pudo guardar la festividad.');
      mostrarToast(data.message || 'Festividad guardada.', 'exito');
      setSeleccion(new Set());
      setNombreFestivo('');
      await cargarMes(true);
    } catch (e) {
      mostrarToast(textoError(e), 'error');
    } finally {
      setGuardando(false);
    }
  };

  const quitarFestividad = async () => {
    if (seleccion.size === 0) { mostrarToast('Selecciona los días que quieres desmarcar.', 'error'); return; }
    setGuardando(true);
    try {
      const res = await fetch(`${API_URL}/api/fechas-especiales`, {
        method: 'DELETE', headers: authHeaders(),
        body: JSON.stringify({ fechas: [...seleccion] }),
      });
      const data = await leerJson<RespuestaApi>(res);
      if (!res.ok || !data?.success) throw new Error(data?.message || 'No se pudieron desmarcar los días.');
      mostrarToast(data.message || 'Días desmarcados.', 'exito');
      setSeleccion(new Set());
      await cargarMes(true);
    } catch (e) {
      mostrarToast(textoError(e), 'error');
    } finally {
      setGuardando(false);
    }
  };

  const diasEnMes = new Date(anio, mes + 1, 0).getDate();
  const offsetInicio = (new Date(anio, mes, 1).getDay() + 6) % 7; // 0 = lunes
  const porFecha = useMemo(() => new Map(dias.map(d => [d.fecha, d])), [dias]);
  const festivoPorFecha = useMemo(() => new Map(festivos.map(f => [f.fecha, f])), [festivos]);

  const maxUnidades = dias.length > 0 ? Math.max(...dias.map(d => d.unidades)) : 1;
  const minUnidades = dias.length > 0 ? Math.min(...dias.map(d => d.unidades)) : 0;

  // Resumen del mes para la franja de cifras
  const resumenMes = useMemo(() => {
    if (dias.length === 0) return null;
    const total = dias.reduce((s, d) => s + d.unidades, 0);
    const pico = dias.reduce((a, b) => (b.unidades > a.unidades ? b : a));
    const festivosMes = dias.filter(d => d.festivo).length;
    const proximo = dias.find(d => d.prox_festivo && d.dias_festivo > 0);
    return {
      total,
      promedio: Math.round(total / dias.length),
      pico,
      festivosMes,
      proximo: proximo?.prox_festivo ?? null,
    };
  }, [dias]);

  // Festividades registradas, una por nombre, con cuántos días ocupa
  const festividades = useMemo(() => {
    const porNombre = new Map<string, { nombre: string; color: string | null; dias: number }>();
    for (const f of festivos) {
      const previa = porNombre.get(f.nombre);
      if (previa) previa.dias += 1;
      else porNombre.set(f.nombre, { nombre: f.nombre, color: f.color, dias: 1 });
    }
    return [...porNombre.values()];
  }, [festivos]);

  const serieMes = useMemo(() => dias.map(d => ({
    dia: Number(d.fecha.slice(8, 10)),
    unidades: d.unidades,
    festivo: d.nombre_festivo,
  })), [dias]);
  const picoSerie = resumenMes ? Number(resumenMes.pico.fecha.slice(8, 10)) : null;
  const mesMinusculas = MESES[mes].toLowerCase();

  /** Tono de oliva según la demanda del día, relativo al mes */
  const nivelDemanda = (unidades: number) => {
    const p = (unidades - minUnidades) / Math.max(1, maxUnidades - minUnidades);
    return NIVELES_DEMANDA[Math.min(NIVELES_DEMANDA.length - 1, Math.floor(p * NIVELES_DEMANDA.length))];
  };

  /**
   * En Fechas especiales el día marcado lleva su color y los días de
   * anticipación previos (cuando la gente empieza a encargar) el mismo color,
   * más suave entre más lejos. Solo es una marca visual: no entra al cálculo.
   */
  const fondoFestivo = (iso: string): { color: string; propio: boolean } | null => {
    const propio = festivoPorFecha.get(iso);
    if (propio?.color) return { color: propio.color, propio: true };
    let mejor: { color: string; cercania: number } | null = null;
    for (const f of festivos) {
      if (!f.color || f.dias_anticipacion <= 0) continue;
      const faltan = diasEntre(iso, f.fecha);
      if (faltan > 0 && faltan <= f.dias_anticipacion) {
        const cercania = 1 - faltan / (f.dias_anticipacion + 1);
        if (!mejor || cercania > mejor.cercania) mejor = { color: f.color, cercania };
      }
    }
    if (!mejor) return null;
    const alfa = Math.round(mejor.cercania * 90 + 15).toString(16).padStart(2, '0');
    return { color: `${mejor.color}${alfa}`, propio: false };
  };

  const maxProducto = detalle && detalle.productos.length > 0 ? detalle.productos[0].unidades : 1;
  const maxCategoria = detalle && detalle.categorias.length > 0 ? detalle.categorias[0].unidades : 1;
  const filasDetalle = detalle ? (vista === 'producto'
    ? detalle.productos.map(p => ({ clave: `p${p.producto_id}`, nombre: p.nombre, unidades: p.unidades, max: maxProducto }))
    : detalle.categorias.map(c => ({ clave: `c${c.nombre}`, nombre: c.nombre, unidades: c.unidades, max: maxCategoria }))) : [];

  const cifrasMes: CifraKpi[] = resumenMes
    ? [
        { etiqueta: `Unidades estimadas en ${mesMinusculas}`, valor: numero(resumenMes.total) },
        {
          etiqueta: 'Día más fuerte',
          valor: numero(resumenMes.pico.unidades),
          nota: `Unidades el ${Number(resumenMes.pico.fecha.slice(8, 10))} de ${mesMinusculas}${resumenMes.pico.nombre_festivo ? ` (${resumenMes.pico.nombre_festivo})` : ''}`,
        },
        { etiqueta: 'Promedio por día', valor: numero(resumenMes.promedio), nota: 'Unidades' },
        {
          etiqueta: 'Fechas especiales del mes',
          valor: numero(resumenMes.festivosMes),
          nota: resumenMes.proximo ? `Sigue: ${resumenMes.proximo}` : undefined,
        },
      ]
    : [];

  const enDemanda = pestana === 'demanda';

  const calendario = (
    <section aria-labelledby="prediccion-calendario-titulo" className="tarjeta-admin p-4 sm:p-5 xl:col-span-8">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="prediccion-calendario-titulo" className="text-[15px] font-semibold text-stone-900">
            {enDemanda ? 'Unidades estimadas por día' : 'Marca los días de festividad'}
          </h2>
          <p className="mt-0.5 text-sm text-stone-500">
            {enDemanda
              ? 'Entre más oscuro el día, más se espera vender. Elige un día para ver el desglose.'
              : 'Elige los días (puedes tomar varios seguidos, como Xantolo) y guárdalos con su nombre y color.'}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => cambiarMes(-1)}
            aria-label="Mes anterior"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-600 transition-colors hover:bg-stone-50 hover:text-stone-900"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <span className="w-36 text-center text-sm font-medium text-stone-900" aria-live="polite">{MESES[mes]} {anio}</span>
          <button
            type="button"
            onClick={() => cambiarMes(1)}
            aria-label="Mes siguiente"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-600 transition-colors hover:bg-stone-50 hover:text-stone-900"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {cargando && <p role="status" className="mb-3 text-sm text-stone-500">Calculando {mesMinusculas}…</p>}

      <div className="mb-2 grid grid-cols-7 gap-1 sm:gap-2" aria-hidden="true">
        {DIAS_SEMANA.map(d => (
          <span key={d} className="text-center text-xs font-medium text-stone-500">
            <span className="hidden lg:inline">{d}</span><span className="lg:hidden">{d.slice(0, 3)}</span>
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {Array.from({ length: offsetInicio }, (_, i) => <div key={`v${i}`} />)}
        {Array.from({ length: diasEnMes }, (_, i) => {
          const dia = i + 1;
          const iso = isoDe(anio, mes, dia);
          const info = porFecha.get(iso);
          const festivo = festivoPorFecha.get(iso);
          const marcado = enDemanda ? diaActivo === iso : seleccion.has(iso);
          const fondo = enDemanda ? null : fondoFestivo(iso);
          // Con fondo de festividad el color va en style (es dato); aquí solo el texto
          const claseFondo = enDemanda
            ? (info ? nivelDemanda(info.unidades) : 'bg-white text-stone-900')
            : fondo
              ? (fondo.propio && !esColorClaro(fondo.color) ? 'text-white' : 'text-stone-900')
              : 'bg-white text-stone-900';
          const nombreDia = `${dia} de ${mesMinusculas}`;
          const etiqueta = enDemanda
            ? `${nombreDia}${info ? `: ${info.unidades} unidades estimadas` : ''}${info?.nombre_festivo ? `, ${info.nombre_festivo}` : ''}`
            : `${nombreDia}${festivo ? `, ${festivo.nombre}` : ''}`;

          return (
            <button
              key={iso}
              type="button"
              onClick={() => (enDemanda ? abrirDia(iso) : alternarSeleccion(iso))}
              aria-label={etiqueta}
              aria-pressed={marcado}
              style={fondo ? { backgroundColor: fondo.color } : undefined}
              className={`flex min-h-[3.75rem] min-w-0 flex-col justify-between rounded-lg border p-1.5 text-left transition-colors sm:min-h-[5rem] sm:p-2 ${claseFondo} ${
                marcado ? 'border-transparent ring-2 ring-acento ring-offset-1' : 'border-stone-200 hover:border-stone-400'
              }`}
            >
              <span className="flex items-start justify-between gap-1">
                <span className="text-sm font-semibold leading-none">{dia}</span>
                {festivo && <Star size={12} className="flex-shrink-0 fill-current opacity-80" aria-hidden="true" />}
              </span>
              {enDemanda && info && (
                <span className="block min-w-0">
                  {info.nombre_festivo && (
                    <span className="mb-0.5 hidden truncate text-xs font-medium leading-tight sm:block">{info.nombre_festivo}</span>
                  )}
                  <span className="block text-sm font-semibold leading-none tabular-nums sm:text-base">{numero(info.unidades)}</span>
                  <span className="mt-0.5 hidden text-xs leading-none opacity-75 sm:block">unidades</span>
                </span>
              )}
              {!enDemanda && festivo && (
                <span className="hidden min-w-0 sm:block">
                  <span className="line-clamp-2 text-xs font-medium leading-tight">{festivo.nombre}</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {enDemanda && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-stone-100 pt-3 text-xs text-stone-500">
          <span>Menos</span>
          <span className="flex gap-1" aria-hidden="true">
            {NIVELES_DEMANDA.map(nivel => <span key={nivel} className={`h-3 w-5 rounded-sm border border-stone-200 ${nivel}`} />)}
          </span>
          <span>Más</span>
          <span className="ml-2 inline-flex items-center gap-1"><Star size={12} className="fill-current" aria-hidden="true" /> Fecha especial</span>
        </div>
      )}
    </section>
  );

  const panelDia = (
    <section aria-label="Desglose del día" className="tarjeta-admin p-5 xl:sticky xl:top-6 xl:col-span-4">
      {cargandoDetalle ? (
        <p role="status" className="py-12 text-center text-sm text-stone-500">Calculando el día…</p>
      ) : errorDetalle ? (
        <Aviso
          tono="error"
          titulo="No pudimos calcular ese día"
          accion={diaActivo ? <Boton variante="secundario" icono={RefreshCw} onClick={() => abrirDia(diaActivo)}>Reintentar</Boton> : undefined}
        >
          {errorDetalle}
        </Aviso>
      ) : !detalle ? (
        <EstadoVacio
          icono={CalendarDays}
          titulo="Elige un día del calendario"
          descripcion="Verás cuánto se espera vender de cada producto ese día."
        />
      ) : (
        <>
          <h2 className="text-[15px] font-semibold text-stone-900">{textoFecha(detalle.fecha)}</h2>
          {detalle.variables.nombre_festivo && (
            <Insignia className="mt-2">
              <Star size={12} className="fill-current" aria-hidden="true" /> {detalle.variables.nombre_festivo}
            </Insignia>
          )}
          {!detalle.variables.nombre_festivo && detalle.variables.prox_festivo && detalle.variables.dias_festivo <= 15 && (
            <p className="mt-1 text-sm text-stone-500">
              Faltan {detalle.variables.dias_festivo} día{detalle.variables.dias_festivo !== 1 ? 's' : ''} para {detalle.variables.prox_festivo}
            </p>
          )}

          <p className="mt-4 text-sm text-stone-500">Unidades estimadas en total</p>
          <p className="text-[1.75rem] font-semibold leading-tight tabular-nums text-stone-900">{numero(detalle.total_unidades)}</p>

          <div className="mt-4">
            <Segmentado opciones={VISTAS} valor={vista} alCambiar={setVista} etiqueta="Desglose" />
          </div>

          {filasDetalle.length === 0 ? (
            <p className="mt-4 text-sm text-stone-500">Sin productos con estimación para este día.</p>
          ) : (
            <ul className="mt-4 max-h-[26rem] space-y-2 overflow-y-auto pr-1">
              {filasDetalle.map(fila => (
                <li key={fila.clave} className="grid grid-cols-[minmax(0,1fr)_2.5rem_3.5rem] items-center gap-2 text-sm">
                  <span className="truncate text-stone-700" title={fila.nombre}>{fila.nombre}</span>
                  <span className="text-right font-medium tabular-nums text-stone-900">{numero(fila.unidades)}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-stone-100" aria-hidden="true">
                    <span
                      className="block h-full rounded-full bg-oliva-600"
                      style={{ width: `${Math.round((fila.unidades / Math.max(fila.max, 1)) * 100)}%` }}
                    />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );

  const panelFestividad = (
    <section aria-labelledby="prediccion-festividad-titulo" className="tarjeta-admin p-5 xl:sticky xl:top-6 xl:col-span-4">
      <h2 id="prediccion-festividad-titulo" className="text-[15px] font-semibold text-stone-900">
        {seleccion.size > 0
          ? `${seleccion.size} día${seleccion.size > 1 ? 's' : ''} seleccionado${seleccion.size > 1 ? 's' : ''}`
          : 'Nueva festividad'}
      </h2>
      <p className="mt-0.5 text-sm text-stone-500">Elige los días en el calendario y después ponles nombre y color.</p>

      <div className="mt-4 space-y-4">
        <div>
          <label htmlFor={idNombre} className="mb-1 block text-sm font-medium text-stone-700">Nombre</label>
          <input
            id={idNombre}
            type="text"
            value={nombreFestivo}
            onChange={e => setNombreFestivo(e.target.value)}
            maxLength={60}
            placeholder="Ej. Día de las Madres"
            className="h-9 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento"
          />
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-stone-700">Color</legend>
          <div className="flex flex-wrap gap-2">
            {COLORES_FESTIVIDAD.map(c => (
              <button
                key={c.valor}
                type="button"
                onClick={() => setColorFestivo(c.valor)}
                aria-label={c.nombre}
                aria-pressed={colorFestivo === c.valor}
                title={c.nombre}
                className={`h-8 w-8 rounded-md ring-offset-2 ${colorFestivo === c.valor ? 'ring-2 ring-stone-900' : ''}`}
                style={{ backgroundColor: c.valor }}
              />
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor={idAnticipacion} className="mb-1 block text-sm font-medium text-stone-700">Días de anticipación</label>
          <div className="flex items-center gap-2">
            <input
              id={idAnticipacion}
              type="number"
              min={0}
              max={30}
              value={anticipacion}
              onChange={e => setAnticipacion(Math.max(0, Math.min(30, Number(e.target.value))))}
              aria-describedby={`${idAnticipacion}-ayuda`}
              className="h-9 w-20 rounded-lg border border-stone-300 bg-white px-3 text-sm tabular-nums text-stone-900 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento"
            />
            <span className="text-sm text-stone-500">días antes de la fecha</span>
          </div>
          <p id={`${idAnticipacion}-ayuda`} className="mt-1 text-xs text-stone-500">
            Solo pinta en el calendario los días previos, cuando la gente empieza a encargar. No cambia la estimación de demanda.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Boton onClick={guardarFestividad} cargando={guardando}>Guardar festividad</Boton>
          <Boton variante="secundario" onClick={quitarFestividad} disabled={guardando}>Desmarcar días</Boton>
        </div>
      </div>

      {festividades.length > 0 && (
        <div className="mt-5 border-t border-stone-200 pt-4">
          <h3 className="text-sm font-semibold text-stone-900">Festividades registradas</h3>
          <ul className="mt-2 max-h-72 space-y-1.5 overflow-y-auto pr-1">
            {festividades.map(f => (
              <li key={f.nombre} className="flex items-center gap-2 text-sm text-stone-700">
                <span
                  className="h-3 w-3 flex-shrink-0 rounded-sm border border-stone-200"
                  style={f.color ? { backgroundColor: f.color } : undefined}
                  aria-hidden="true"
                />
                <span className="truncate">{f.nombre}</span>
                <span className="ml-auto flex-shrink-0 text-xs tabular-nums text-stone-500">
                  {f.dias} día{f.dias !== 1 ? 's' : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );

  const contenido = (
    <>
      {error ? (
        <Aviso
          tono="error"
          titulo="No pudimos cargar el calendario"
          accion={<Boton variante="secundario" icono={RefreshCw} onClick={() => cargarMes()}>Reintentar</Boton>}
        >
          {error}
        </Aviso>
      ) : enDemanda && (
        <>
          <Aviso>
            La estimación se calcula con el historial de ventas disponible (pedidos completados y entregados) y las
            fechas especiales que {enGerencia ? 'marca Dirección' : 'marques'}. Tómala como una orientación para
            producir, no como una cifra segura.
          </Aviso>
          {/* El modelo extrapola fuera del periodo con el que se entrenó:
              no cambia el cálculo, pero conviene que se vea */}
          {horizonte?.fuera && (
            <Aviso tono="aviso">
              Este mes queda fuera del periodo con el que se entrenó el modelo ({textoFecha(horizonte.rango.desde)} al{' '}
              {textoFecha(horizonte.rango.hasta)}), a {numero(horizonte.dias)} días de distancia: las cifras se apoyan
              en la tendencia proyectada y no en ventas observadas en fechas parecidas.
            </Aviso>
          )}
          {(cargando || cifrasMes.length > 0) && (
            <FranjaKpi cifras={cifrasMes} cargando={cargando} celdasCargando={4} etiqueta="Resumen del mes" />
          )}
        </>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {calendario}
        {enDemanda ? panelDia : panelFestividad}
      </div>

      {/* Curva del mes: se ve de un vistazo cómo sube la demanda hacia las festividades */}
      {enDemanda && !cargando && !error && serieMes.length > 0 && (
        <section aria-labelledby="prediccion-curva-titulo" className="tarjeta-admin p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 id="prediccion-curva-titulo" className="text-[15px] font-semibold text-stone-900">
                Cómo se mueve la demanda en {mesMinusculas}
              </h2>
              <p className="mt-0.5 text-sm text-stone-500">La subida antes de una fecha especial son los encargos anticipados.</p>
            </div>
            {resumenMes?.pico.nombre_festivo && (
              <p className="text-sm text-stone-500">
                El pico cae en {resumenMes.pico.nombre_festivo}, día {Number(resumenMes.pico.fecha.slice(8, 10))}
              </p>
            )}
          </div>
          <div className="mt-4">
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={serieMes} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={coloresGrafica.rejilla} vertical={false} />
                <XAxis dataKey="dia" tick={{ fill: coloresGrafica.texto, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: coloresGrafica.texto, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v) => [`${Number(v ?? 0)} unidades`, 'Estimado']}
                  labelFormatter={(d) => `${d} de ${mesMinusculas}`}
                  contentStyle={{ borderRadius: 8, border: `1px solid ${coloresGrafica.rejilla}`, fontSize: 13 }}
                />
                <Area
                  type="monotone"
                  dataKey="unidades"
                  stroke={coloresGrafica.principal}
                  strokeWidth={2}
                  fill={coloresGrafica.principalSuave}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
                {picoSerie !== null && resumenMes && (
                  <ReferenceDot x={picoSerie} y={resumenMes.pico.unidades} r={4}
                    fill={coloresGrafica.principal} stroke="white" strokeWidth={2} />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </>
  );

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Predicción de demanda"
        subtitulo={
          enGerencia
            ? 'Cuánto se espera vender cada día, por producto, y las fechas especiales que lo mueven. Las fechas especiales las marca Dirección.'
            : 'Cuánto se espera vender cada día, por producto, y las fechas especiales que lo mueven.'
        }
      />

      {/* Gerencia solo consulta el calendario: marcar o borrar fechas especiales es de dirección */}
      {enGerencia ? (
        <div className="space-y-6">{contenido}</div>
      ) : (
        <div className="space-y-6">
          <Pestanas
            pestanas={[
              { valor: 'demanda', etiqueta: 'Calendario de demanda' },
              { valor: 'fechas', etiqueta: 'Fechas especiales' },
            ]}
            valor={pestana}
            alCambiar={cambiarPestana}
            etiqueta="Secciones de la predicción de demanda"
            idBase={idPestanas}
          />

          <PanelPestana idBase={idPestanas} valor={pestana} className="space-y-6">
            {contenido}
          </PanelPestana>
        </div>
      )}

      {toast && (
        <Aviso key={toast.id} tono={toast.tono} flotante autoCerrarMs={3500} alCerrar={() => setToast(null)}>
          {toast.texto}
        </Aviso>
      )}
    </div>
  );
};

export default PrediccionDemanda;
