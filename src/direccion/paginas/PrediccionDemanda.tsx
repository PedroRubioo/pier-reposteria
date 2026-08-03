import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CalendarDays, ChevronLeft, ChevronRight, Star, Sparkles, Check, AlertCircle,
  Trash2, ClipboardList, Package, Layers, TrendingUp, CalendarClock, BarChart3
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceDot,
} from 'recharts';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import { paletaGraficas, conAlfa } from '../../utils/paletaGraficas';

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

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

// Paleta sugerida para las festividades (tonos del negocio)
const COLORES_SUGERIDOS = ['#8B5E3C', '#C9A227', '#B3352E', '#6B7C3E', '#D4A574', '#D06A88', '#4E9AC7', '#4E7A8C'];

const token = () => localStorage.getItem('pierreposteria_token');
const authHeaders = () => ({ 'Authorization': `Bearer ${token()}`, 'Content-Type': 'application/json' });

const isoDe = (anio: number, mes: number, dia: number) =>
  `${anio}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

const textoFecha = (iso: string) => {
  const t = new Date(`${iso}T12:00:00`).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

const PrediccionDemanda = () => {
  const hoy = new Date();
  const [pestana, setPestana] = useState<'demanda' | 'festivos'>('demanda');
  const [anio, setAnio] = useState(hoy.getFullYear());
  const [mes, setMes] = useState(hoy.getMonth());

  const [dias, setDias] = useState<DiaDemanda[]>([]);
  const [horizonte, setHorizonte] = useState<Horizonte | null>(null);
  const [festivos, setFestivos] = useState<FechaEspecial[]>([]);
  const [detalle, setDetalle] = useState<DetalleDia | null>(null);
  const [diaActivo, setDiaActivo] = useState<string | null>(null);
  const [vista, setVista] = useState<'producto' | 'categoria'>('producto');
  const [cargando, setCargando] = useState(true);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);

  // Edición de festividades
  const [seleccion, setSeleccion] = useState<Set<string>>(new Set());
  const [nombreFestivo, setNombreFestivo] = useState('');
  const [colorFestivo, setColorFestivo] = useState(COLORES_SUGERIDOS[0]);
  const [anticipacion, setAnticipacion] = useState(3);
  const [guardando, setGuardando] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);

  const mostrarToast = (msg: string, tipo: 'exito' | 'error') => {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 3000);
  };

  const cargarMes = useCallback(async () => {
    setCargando(true);
    try {
      const [demandaRes, festivosRes] = await Promise.all([
        fetch(`${API_URL}/api/demanda/mes?anio=${anio}&mes=${mes + 1}`, { headers: authHeaders() }).then(r => r.json()),
        fetch(`${API_URL}/api/fechas-especiales`, { headers: authHeaders() }).then(r => r.json()),
      ]);
      if (demandaRes.success) {
        setDias(demandaRes.dias);
        setHorizonte(demandaRes.horizonte ?? null);
      }
      if (festivosRes.success) setFestivos(festivosRes.fechas);
    } catch { mostrarToast('No se pudo cargar el calendario', 'error'); }
    finally { setCargando(false); }
  }, [anio, mes]);

  useEffect(() => { cargarMes(); }, [cargarMes]);

  const abrirDia = async (iso: string) => {
    setDiaActivo(iso);
    setCargandoDetalle(true);
    try {
      const res = await fetch(`${API_URL}/api/demanda/dia?fecha=${iso}&limite=20`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success) setDetalle(data);
    } catch { mostrarToast('No se pudo calcular ese día', 'error'); }
    finally { setCargandoDetalle(false); }
  };

  const cambiarMes = (delta: number) => {
    const d = new Date(anio, mes + delta, 1);
    setAnio(d.getFullYear());
    setMes(d.getMonth());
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
    if (seleccion.size === 0) { mostrarToast('Selecciona al menos un día en el calendario', 'error'); return; }
    if (nombreFestivo.trim().length < 2) { mostrarToast('Escribe el nombre de la festividad', 'error'); return; }
    setGuardando(true);
    try {
      const res = await fetch(`${API_URL}/api/fechas-especiales`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ fechas: [...seleccion], nombre: nombreFestivo.trim(), color: colorFestivo, dias_anticipacion: anticipacion }),
      });
      const data = await res.json();
      if (data.success) {
        mostrarToast(data.message, 'exito');
        setSeleccion(new Set());
        setNombreFestivo('');
        await cargarMes();
      } else { mostrarToast(data.message, 'error'); }
    } catch { mostrarToast('Error de conexión', 'error'); }
    finally { setGuardando(false); }
  };

  const quitarFestividad = async () => {
    if (seleccion.size === 0) { mostrarToast('Selecciona los días que quieres desmarcar', 'error'); return; }
    setGuardando(true);
    try {
      const res = await fetch(`${API_URL}/api/fechas-especiales`, {
        method: 'DELETE', headers: authHeaders(),
        body: JSON.stringify({ fechas: [...seleccion] }),
      });
      const data = await res.json();
      if (data.success) {
        mostrarToast(data.message, 'exito');
        setSeleccion(new Set());
        await cargarMes();
      } else { mostrarToast(data.message, 'error'); }
    } catch { mostrarToast('Error de conexión', 'error'); }
    finally { setGuardando(false); }
  };

  const diasEnMes = new Date(anio, mes + 1, 0).getDate();
  const offsetInicio = (new Date(anio, mes, 1).getDay() + 6) % 7; // 0 = lunes
  const porFecha = useMemo(() => new Map(dias.map(d => [d.fecha, d])), [dias]);
  const festivoPorFecha = useMemo(() => new Map(festivos.map(f => [f.fecha, f])), [festivos]);

  const maxUnidades = dias.length > 0 ? Math.max(...dias.map(d => d.unidades)) : 1;
  const minUnidades = dias.length > 0 ? Math.min(...dias.map(d => d.unidades)) : 0;

  // Resumen del mes para la fila de indicadores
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
      proximo: proximo ? { nombre: proximo.prox_festivo as string, dias: proximo.dias_festivo } : null,
    };
  }, [dias]);

  const paleta = paletaGraficas();
  const serieMes = useMemo(() => dias.map(d => ({
    dia: Number(d.fecha.slice(8, 10)),
    unidades: d.unidades,
    festivo: d.nombre_festivo,
  })), [dias]);
  const picoSerie = resumenMes ? Number(resumenMes.pico.fecha.slice(8, 10)) : null;

  /** Intensidad de color según la demanda del día (verde del tema) */
  const estiloDemanda = (unidades: number) => {
    const rango = Math.max(1, maxUnidades - minUnidades);
    const p = (unidades - minUnidades) / rango;
    return { backgroundColor: `rgb(var(--pier-verde) / ${(0.08 + p * 0.64).toFixed(2)})`, color: p > 0.55 ? '#fff' : '#3d3a33' };
  };

  /** En la pestaña de festivos, los días cercanos toman el mismo color degradado */
  const estiloFestivo = (iso: string) => {
    const propio = festivoPorFecha.get(iso);
    if (propio?.color) return { backgroundColor: propio.color, color: '#fff', borderColor: propio.color };
    let mejor: { color: string; cercania: number } | null = null;
    for (const f of festivos) {
      if (!f.color) continue;
      const delta = Math.abs(Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${f.fecha}T00:00:00Z`)) / 86400000));
      const ventana = Math.max(f.dias_anticipacion, 5);
      if (delta > 0 && delta <= ventana) {
        const cercania = 1 - delta / (ventana + 1);
        if (!mejor || cercania > mejor.cercania) mejor = { color: f.color, cercania };
      }
    }
    if (mejor) return { backgroundColor: `${mejor.color}${Math.round(mejor.cercania * 90 + 15).toString(16).padStart(2, '0')}`, color: '#3d3a33' };
    return {};
  };

  const maxProducto = detalle && detalle.productos.length > 0 ? detalle.productos[0].unidades : 1;
  const maxCategoria = detalle && detalle.categorias.length > 0 ? detalle.categorias[0].unidades : 1;
  const filasDetalle = detalle ? (vista === 'producto'
    ? detalle.productos.map(p => ({ clave: `p${p.producto_id}`, nombre: p.nombre, unidades: p.unidades, max: maxProducto }))
    : detalle.categorias.map(c => ({ clave: `c${c.nombre}`, nombre: c.nombre, unidades: c.unidades, max: maxCategoria }))) : [];

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Predicción de Demanda"
        subtitulo="Cuánto se va a vender cada día, por producto, tomando en cuenta las fechas especiales del negocio"
        icono={CalendarDays}
        acento="bg-purple-100 text-purple-700"
        acciones={
          <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1">
            <button onClick={() => { setPestana('demanda'); setSeleccion(new Set()); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all presionable ${pestana === 'demanda' ? 'bg-[#2d1b4e] text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
              Calendario de demanda
            </button>
            <button onClick={() => setPestana('festivos')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all presionable ${pestana === 'festivos' ? 'bg-[#2d1b4e] text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
              Fechas especiales
            </button>
          </div>
        }
      />

      {cargando ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="h-28 esqueleto" /><div className="h-28 esqueleto" /><div className="h-28 esqueleto" /><div className="h-28 esqueleto" />
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <div className="h-[34rem] esqueleto xl:col-span-8" /><div className="h-[34rem] esqueleto xl:col-span-4" />
          </div>
        </div>
      ) : (
        <>
          {/* Indicadores del mes */}
          {pestana === 'demanda' && resumenMes && (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 lista-escalonada">
              <div className="tarjeta-admin tarjeta-admin-hover p-5">
                <div className="w-10 h-10 bg-pier-verde/10 rounded-lg flex items-center justify-center mb-3">
                  <BarChart3 size={20} className="text-pier-verde-oscuro" />
                </div>
                <p className="text-2xl font-bold text-gray-800">{resumenMes.total.toLocaleString('es-MX')}</p>
                <p className="text-xs text-gray-500 mt-1">Unidades estimadas en {MESES[mes]}</p>
              </div>
              <div className="tarjeta-admin tarjeta-admin-hover p-5">
                <div className="w-10 h-10 bg-pier-dorado/15 rounded-lg flex items-center justify-center mb-3">
                  <TrendingUp size={20} className="text-pier-dorado-oscuro" />
                </div>
                <p className="text-2xl font-bold text-gray-800">{resumenMes.pico.unidades}</p>
                <p className="text-xs text-gray-500 mt-1">
                  Día más fuerte · {Number(resumenMes.pico.fecha.slice(8, 10))} de {MESES[mes].toLowerCase()}
                  {resumenMes.pico.nombre_festivo ? ` (${resumenMes.pico.nombre_festivo})` : ''}
                </p>
              </div>
              <div className="tarjeta-admin tarjeta-admin-hover p-5">
                <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center mb-3">
                  <CalendarDays size={20} className="text-blue-600" />
                </div>
                <p className="text-2xl font-bold text-gray-800">{resumenMes.promedio}</p>
                <p className="text-xs text-gray-500 mt-1">Promedio por día del mes</p>
              </div>
              <div className="tarjeta-admin tarjeta-admin-hover p-5">
                <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center mb-3">
                  <CalendarClock size={20} className="text-purple-600" />
                </div>
                <p className="text-2xl font-bold text-gray-800">{resumenMes.festivosMes}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {resumenMes.festivosMes === 1 ? 'Fecha especial este mes' : 'Fechas especiales este mes'}
                  {resumenMes.proximo ? ` · sigue ${resumenMes.proximo.nombre}` : ''}
                </p>
              </div>
            </div>
          )}

          {/* El modelo extrapola fuera del periodo con el que se entrenó:
              no cambia el cálculo, pero conviene que se vea */}
          {pestana === 'demanda' && horizonte?.fuera && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 anim-aparicion">
              <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
              <p className="text-sm text-amber-900">
                Estimación fuera del periodo con el que se entrenó el modelo
                {' '}(<span className="font-medium">{textoFecha(horizonte.rango.desde)} al {textoFecha(horizonte.rango.hasta)}</span>).
                Este mes queda a {horizonte.dias.toLocaleString('es-MX')} días de distancia, así que
                las cifras se apoyan en la tendencia proyectada y no en ventas
                observadas en fechas parecidas. Úsalas como orientación.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Calendario */}
            <div className="xl:col-span-8 tarjeta-admin p-5 anim-aparicion">
              <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
                <div>
                  <h3 className="font-bold text-gray-800">
                    {pestana === 'demanda' ? 'Unidades estimadas por día' : 'Marca los días de festividad'}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {pestana === 'demanda'
                      ? 'Entre más fuerte el verde, más se espera vender. Toca un día para ver el desglose.'
                      : 'Toca los días para seleccionarlos (puedes elegir varios seguidos, como Xantolo) y guárdalos con su nombre y color.'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => cambiarMes(-1)} title="Mes anterior"
                    className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-500 hover:bg-pier-arena transition-colors presionable">
                    <ChevronLeft size={17} />
                  </button>
                  <span className="text-sm font-semibold text-gray-700 w-40 text-center">{MESES[mes]} {anio}</span>
                  <button onClick={() => cambiarMes(1)} title="Mes siguiente"
                    className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-500 hover:bg-pier-arena transition-colors presionable">
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-2 mb-2">
                {DIAS_SEMANA.map(d => (
                  <span key={d} className="text-center text-[11px] font-bold text-gray-400 uppercase tracking-wide">
                    <span className="hidden lg:inline">{d}</span><span className="lg:hidden">{d.slice(0, 3)}</span>
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: offsetInicio }, (_, i) => <div key={`v${i}`} />)}
                {Array.from({ length: diasEnMes }, (_, i) => {
                  const dia = i + 1;
                  const iso = isoDe(anio, mes, dia);
                  const info = porFecha.get(iso);
                  const festivo = festivoPorFecha.get(iso);
                  const seleccionado = seleccion.has(iso);
                  const activo = diaActivo === iso;
                  const estilo = pestana === 'demanda'
                    ? (info ? estiloDemanda(info.unidades) : {})
                    : estiloFestivo(iso);

                  return (
                    <button key={iso}
                      onClick={() => pestana === 'demanda' ? abrirDia(iso) : alternarSeleccion(iso)}
                      style={estilo}
                      className={`relative rounded-xl p-2.5 text-left transition-all hover:scale-[1.03] border min-h-[5rem] flex flex-col justify-between ${
                        seleccionado ? 'ring-2 ring-[#2d1b4e] ring-offset-1 border-transparent' : activo ? 'ring-2 ring-pier-verde-oscuro ring-offset-1 border-transparent' : 'border-gray-100'
                      }`}>
                      <div className="flex items-start justify-between gap-1">
                        <span className="text-sm font-bold leading-none">{dia}</span>
                        {festivo && <Star size={11} className="flex-shrink-0 fill-current opacity-80" />}
                      </div>
                      {pestana === 'demanda' && info && (
                        <div>
                          {info.nombre_festivo && (
                            <span className="block text-[10px] font-semibold leading-tight truncate mb-0.5 opacity-90">{info.nombre_festivo}</span>
                          )}
                          <span className="block text-base font-bold leading-none">{info.unidades}</span>
                          <span className="block text-[10px] opacity-70 leading-none mt-0.5">unidades</span>
                        </div>
                      )}
                      {pestana === 'festivos' && festivo && (
                        <span className="block text-[11px] font-semibold leading-tight line-clamp-2">{festivo.nombre}</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {pestana === 'demanda' && (
                <div className="flex items-center gap-3 mt-4 pt-3 border-t border-gray-100">
                  <span className="text-[11px] text-gray-500">Menos</span>
                  <div className="flex-1 h-2 rounded-full" style={{ background: 'linear-gradient(to right, rgb(var(--pier-verde) / 0.08), rgb(var(--pier-verde) / 0.72))' }} />
                  <span className="text-[11px] text-gray-500">Más</span>
                  <span className="text-[11px] text-gray-500 ml-2 flex items-center gap-1"><Star size={10} className="fill-current" /> Fecha especial</span>
                </div>
              )}
            </div>

            {/* Panel derecho */}
            {pestana === 'demanda' ? (
              <div className="xl:col-span-4 tarjeta-admin p-5 anim-aparicion xl:sticky xl:top-6">
                {!detalle ? (
                  <div className="text-center py-16">
                    <CalendarDays size={44} className="mx-auto text-gray-300 mb-3" />
                    <p className="text-sm text-gray-500 font-medium">Toca un día del calendario</p>
                    <p className="text-xs text-gray-400 mt-1">Verás cuánto conviene producir de cada producto.</p>
                  </div>
                ) : cargandoDetalle ? (
                  <div className="space-y-3"><div className="h-6 esqueleto" /><div className="h-72 esqueleto" /></div>
                ) : (
                  <>
                    <p className="text-sm font-bold text-gray-800">{textoFecha(detalle.fecha)}</p>
                    {detalle.variables.nombre_festivo && (
                      <span className="inline-flex items-center gap-1.5 bg-gradient-to-r from-pier-dorado to-pier-dorado-oscuro text-white text-[11px] font-bold px-3 py-1.5 rounded-full mt-2">
                        <Star size={11} fill="currentColor" /> {detalle.variables.nombre_festivo}
                      </span>
                    )}
                    {!detalle.variables.nombre_festivo && detalle.variables.prox_festivo && detalle.variables.dias_festivo <= 15 && (
                      <p className="text-[11px] text-pier-dorado-oscuro mt-1.5">
                        Faltan {detalle.variables.dias_festivo} día{detalle.variables.dias_festivo !== 1 ? 's' : ''} para {detalle.variables.prox_festivo}
                      </p>
                    )}

                    <div className="flex items-end gap-2 mt-3">
                      <p className="text-4xl font-bold text-pier-verde-oscuro leading-none">{detalle.total_unidades}</p>
                      <p className="text-xs text-gray-500 mb-0.5">unidades estimadas en total</p>
                    </div>

                    <div className="flex gap-1.5 mt-4 mb-3">
                      <button onClick={() => setVista('producto')}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors presionable flex items-center justify-center gap-1.5 ${vista === 'producto' ? 'bg-pier-verde text-white' : 'bg-pier-arena text-gray-600'}`}>
                        <Package size={12} /> Por producto
                      </button>
                      <button onClick={() => setVista('categoria')}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors presionable flex items-center justify-center gap-1.5 ${vista === 'categoria' ? 'bg-pier-verde text-white' : 'bg-pier-arena text-gray-600'}`}>
                        <Layers size={12} /> Por categoría
                      </button>
                    </div>

                    <div className="space-y-1.5 max-h-[26rem] overflow-y-auto pr-1">
                      {filasDetalle.map(fila => (
                        <div key={fila.clave} className="flex items-center gap-2">
                          <span className="w-36 text-xs text-gray-600 truncate flex-shrink-0" title={fila.nombre}>{fila.nombre}</span>
                          <span className="w-6 text-xs font-bold text-pier-verde-oscuro text-right flex-shrink-0">{fila.unidades}</span>
                          <div className="flex-1 h-2 bg-pier-arena rounded-full overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-pier-verde-claro to-pier-verde rounded-full"
                              style={{ width: `${Math.round((fila.unidades / Math.max(fila.max, 1)) * 100)}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>

                    <button className="mt-4 w-full flex items-center justify-center gap-2 bg-pier-verde hover:bg-pier-verde-oscuro text-white rounded-xl py-2.5 text-sm font-semibold transition-colors presionable">
                      <ClipboardList size={15} /> Generar plan de producción
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div className="xl:col-span-4 tarjeta-admin p-5 anim-aparicion xl:sticky xl:top-6">
                <h3 className="font-bold text-gray-800 mb-1">
                  {seleccion.size > 0 ? `${seleccion.size} día${seleccion.size > 1 ? 's' : ''} seleccionado${seleccion.size > 1 ? 's' : ''}` : 'Nueva festividad'}
                </h3>
                <p className="text-xs text-gray-500 mb-4">
                  Los días cercanos se pintan más suaves: es cuando la gente empieza a encargar.
                </p>

                <label className="block text-xs font-semibold text-gray-600 mb-1">Nombre</label>
                <input type="text" value={nombreFestivo} onChange={e => setNombreFestivo(e.target.value)} maxLength={60}
                  placeholder="Ej. Día de las Madres"
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-400 mb-4" />

                <label className="block text-xs font-semibold text-gray-600 mb-2">Color</label>
                <div className="flex flex-wrap gap-2 mb-4">
                  {COLORES_SUGERIDOS.map(c => (
                    <button key={c} onClick={() => setColorFestivo(c)} title={c}
                      className={`w-9 h-9 rounded-lg transition-transform hover:scale-110 ${colorFestivo === c ? 'ring-2 ring-offset-2 ring-[#2d1b4e]' : ''}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>

                <label className="block text-xs font-semibold text-gray-600 mb-1">Se empieza a encargar con</label>
                <div className="flex items-center gap-2 mb-5">
                  <input type="number" min={0} max={30} value={anticipacion}
                    onChange={e => setAnticipacion(Math.max(0, Math.min(30, Number(e.target.value))))}
                    className="w-20 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-400" />
                  <span className="text-xs text-gray-500">días de anticipación</span>
                </div>

                <div className="flex gap-2">
                  <button onClick={guardarFestividad} disabled={guardando}
                    className="flex-1 flex items-center justify-center gap-2 bg-[#2d1b4e] text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-[#3a2260] transition-colors disabled:opacity-50 presionable">
                    <Sparkles size={15} /> Guardar
                  </button>
                  <button onClick={quitarFestividad} disabled={guardando}
                    className="flex items-center justify-center gap-2 border border-red-200 text-red-600 rounded-xl px-4 py-2.5 text-sm font-semibold hover:bg-red-50 transition-colors disabled:opacity-50 presionable">
                    <Trash2 size={15} />
                  </button>
                </div>

                {festivos.length > 0 && (
                  <div className="mt-5 pt-4 border-t border-gray-100">
                    <p className="text-[11px] font-bold text-gray-400 tracking-wide mb-2">FESTIVIDADES REGISTRADAS</p>
                    <div className="space-y-1 max-h-72 overflow-y-auto pr-1">
                      {[...new Map(festivos.map(f => [f.nombre, f])).values()].map(f => (
                        <div key={f.nombre} className="flex items-center gap-2 text-xs text-gray-600">
                          <span className="w-3 h-3 rounded flex-shrink-0" style={{ backgroundColor: f.color || '#ccc' }} />
                          <span className="truncate">{f.nombre}</span>
                          <span className="ml-auto text-gray-400 text-[10px] flex-shrink-0">
                            {festivos.filter(x => x.nombre === f.nombre).length} día(s)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Curva del mes: se ve de un vistazo cómo sube la demanda hacia las festividades */}
          {pestana === 'demanda' && serieMes.length > 0 && (
            <div className="tarjeta-admin p-5 anim-aparicion">
              <div className="flex items-center justify-between flex-wrap gap-2 mb-1">
                <h3 className="font-bold text-gray-800">Cómo se mueve la demanda en {MESES[mes]}</h3>
                {resumenMes?.pico.nombre_festivo && (
                  <span className="text-xs text-gray-500">
                    El pico cae en {resumenMes.pico.nombre_festivo}, día {Number(resumenMes.pico.fecha.slice(8, 10))}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 mb-4">La subida antes de una fecha especial son los encargos anticipados.</p>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={serieMes} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="relleno-demanda" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={conAlfa(paleta.verde, 0.35)} />
                      <stop offset="100%" stopColor={conAlfa(paleta.verde, 0.02)} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={paleta.rejilla} vertical={false} />
                  <XAxis dataKey="dia" tick={{ fill: paleta.textoSuave, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: paleta.textoSuave, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v) => [`${Number(v ?? 0)} unidades`, 'Estimado']}
                    labelFormatter={(d) => `${d} de ${MESES[mes].toLowerCase()}`}
                    contentStyle={{ borderRadius: 12, border: '1px solid #f3f4f6', fontSize: 13 }}
                  />
                  <Area type="monotone" dataKey="unidades" stroke={paleta.verde} strokeWidth={2}
                    fill="url(#relleno-demanda)" dot={false} activeDot={{ r: 5 }} />
                  {picoSerie !== null && resumenMes && (
                    <ReferenceDot x={picoSerie} y={resumenMes.pico.unidades} r={5}
                      fill={paleta.dorado} stroke="#fff" strokeWidth={2} />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertCircle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.msg}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default PrediccionDemanda;
