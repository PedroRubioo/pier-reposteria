import { useState } from 'react';
import {
  BrainCircuit, Sparkles, TrendingUp, Users, Database, Target, MonitorSmartphone,
  FlaskConical, Star, CalendarDays, Plus, ChevronLeft, ChevronRight, ClipboardList, type LucideIcon
} from 'lucide-react';
import {
  PREDICCIONES, fechaEspecialDe, nivelDemanda, NIVELES,
  desglosePorCategoria, desglosePorProducto, type NivelDemanda
} from '../datos/prediccionesMock';

type ClaveTab = 'recomendacion' | 'demanda' | 'segmentos';

interface Modulo {
  clave: ClaveTab;
  nombre: string;
  icono: LucideIcon;
  tecnica: string;
  tablas: string;
  objetivo: string;
  pantallas: string;
  ruta: string;
}

const MODULOS: Modulo[] = [
  {
    clave: 'recomendacion',
    nombre: 'Recomendaciones',
    icono: Sparkles,
    tecnica: 'Reglas de asociación (Apriori)',
    tablas: 'tblpedidos + tblpedido_items',
    objetivo: 'Reglas {A} → {B} evaluadas con soporte, confianza y lift',
    pantallas: 'Detalle de producto y Carrito · módulo Cliente',
    ruta: '/producto/chocoflan',
  },
  {
    clave: 'demanda',
    nombre: 'Predicción de demanda',
    icono: TrendingUp,
    tecnica: 'Regresión Lineal · se reentrena con las ventas acumuladas',
    tablas: 'tblpedidos + tblpedido_items + tblproductos + tblcategorias + tblfechas_especiales',
    objetivo: 'unidades_vendidas por categoría o producto y día (valor continuo)',
    pantallas: 'Simulador de Producción · módulo Gerencia',
    ruta: '/gerencia/prediccion',
  },
  {
    clave: 'segmentos',
    nombre: 'Segmentos de clientes',
    icono: Users,
    tecnica: 'K-Means sobre RFM extendido (recencia, frecuencia, monto + ticket_prom, antiguedad, prod_dist) · codo + dendrograma',
    tablas: 'tblpedidos + tblusuarios + tblpedido_items',
    objetivo: 'Descubrir los grupos naturales: VIP, ocasionales e inactivos',
    pantallas: 'Reportes Gerenciales + Gestión de Promociones · módulo Gerencia',
    ruta: '/gerencia/reportes',
  },
];

interface Recomendado {
  emoji: string;
  nombre: string;
  precio: number;
  confianza: number;
  gradiente: string;
}

const RECOMENDADOS: Recomendado[] = [
  { emoji: '🥭', nombre: 'Freeze Mango Chilito', precio: 60, confianza: 73, gradiente: 'from-pier-dorado-claro to-pier-dorado' },
  { emoji: '☕', nombre: 'Americano', precio: 30, confianza: 68, gradiente: 'from-pier-arena to-pier-arena-oscuro' },
  { emoji: '🥤', nombre: 'Frappe Taro', precio: 70, confianza: 61, gradiente: 'from-pier-verde-claro/50 to-pier-verde-claro' },
];

const NOMBRES_MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
// Semana con la convención del modelo: 0 = lunes … 6 = domingo
const DIAS_SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

// Colores del tema activo por nivel de demanda (leyenda visible en el calendario)
const CLASES_NIVEL: Record<NivelDemanda, string> = {
  baja: 'bg-pier-arena text-gray-600',
  media: 'bg-pier-verde-claro/40 text-pier-verde-oscuro',
  alta: 'bg-pier-verde/70 text-white',
  pico: 'bg-pier-dorado text-white',
};

const fechaIso = (anio: number, mes: number, dia: number) =>
  `${anio}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

interface Segmento {
  emoji: string;
  nombre: string;
  clientes: number;
  porcentaje: number;
  recencia: string;
  pedidos: string;
  gasto: string;
  borde: string;
  barra: string;
  boton: string;
  textoBoton: string;
}

const SEGMENTOS: Segmento[] = [
  {
    emoji: '💎', nombre: 'Clientes VIP', clientes: 60, porcentaje: 20,
    recencia: '7 días', pedidos: '25 pedidos', gasto: '$8,342',
    borde: 'border-t-pier-verde', barra: 'bg-pier-verde',
    boton: 'bg-pier-verde hover:bg-pier-verde-oscuro text-white',
    textoBoton: 'Crear promoción para este segmento',
  },
  {
    emoji: '🛍️', nombre: 'Ocasionales', clientes: 159, porcentaje: 53,
    recencia: '36 días', pedidos: '6 pedidos', gasto: '$1,484',
    borde: 'border-t-pier-dorado', barra: 'bg-pier-dorado',
    boton: 'bg-pier-dorado hover:bg-pier-dorado-oscuro text-white',
    textoBoton: 'Crear promoción para este segmento',
  },
  {
    emoji: '😴', nombre: 'Inactivos', clientes: 81, porcentaje: 27,
    recencia: '129 días', pedidos: '2 pedidos', gasto: '$452',
    borde: 'border-t-gray-300', barra: 'bg-gray-300',
    boton: 'bg-gray-100 hover:bg-gray-200 text-gray-600',
    textoBoton: 'Campaña «te extrañamos»',
  },
];

/** Marco tipo navegador con la ruta del sistema donde vive cada pantalla */
const MarcoNavegador = ({ ruta, children }: { ruta: string; children: React.ReactNode }) => (
  <div className="bg-white rounded-2xl border border-gray-200 shadow-xl overflow-hidden">
    <div className="flex items-center gap-1.5 px-4 py-2.5 bg-gray-100 border-b border-gray-200">
      <span className="w-3 h-3 rounded-full bg-red-400" />
      <span className="w-3 h-3 rounded-full bg-yellow-400" />
      <span className="w-3 h-3 rounded-full bg-green-400" />
      <div className="ml-3 flex-1 bg-white rounded-lg px-3 py-1 text-xs text-gray-500 border border-gray-200 truncate">
        pier-reposteria.vercel.app<span className="text-gray-800 font-medium">{ruta}</span>
      </div>
    </div>
    {children}
  </div>
);

/** Recomendaciones de acompañantes en el detalle de producto del cliente */
const VistaRecomendacion = () => (
  <div className="bg-pier-arena p-5 sm:p-8">
    <div className="bg-white rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row gap-6">
      <div className="w-full sm:w-44 h-44 rounded-xl bg-gradient-to-br from-pier-dorado-claro to-pier-dorado flex items-center justify-center text-7xl flex-shrink-0">
        🍮
      </div>
      <div className="min-w-0">
        <h3 className="font-heading text-2xl font-bold text-pier-verde-oscuro">Chocoflan</h3>
        <p className="text-sm text-pier-dorado mt-1">★★★★★ <span className="text-gray-400">(reseñas de clientes)</span></p>
        <p className="text-sm text-gray-600 mt-2 leading-relaxed">
          El clásico pastel imposible: mitad flan cremoso, mitad panqué de chocolate. El favorito de la casa.
        </p>
        <p className="mt-3 text-xl font-bold text-pier-verde-oscuro">
          $225 <span className="text-sm font-normal text-gray-400">chico</span>
          <span className="mx-2 text-gray-300">·</span>
          $380 <span className="text-sm font-normal text-gray-400">grande</span>
        </p>
        <div className="flex items-center gap-2 mt-3">
          <span className="px-4 py-1.5 rounded-full text-xs font-semibold bg-pier-verde text-white">Chico</span>
          <span className="px-4 py-1.5 rounded-full text-xs font-semibold border border-pier-verde/40 text-pier-verde-oscuro">Grande</span>
          <button className="ml-2 px-5 py-2 bg-pier-verde hover:bg-pier-verde-oscuro text-white rounded-xl text-sm font-semibold transition-colors">
            Agregar al carrito
          </button>
        </div>
      </div>
    </div>

    <div className="mt-6">
      <div className="flex items-center gap-2.5 flex-wrap">
        <h4 className="font-heading text-xl font-bold text-pier-verde-oscuro">Quienes compraron esto también llevaron…</h4>
        <span className="text-[10px] font-bold tracking-wide bg-pier-dorado-claro/60 text-pier-dorado-oscuro px-2.5 py-1 rounded-full">
          REGLAS DE ASOCIACIÓN · APRIORI
        </span>
      </div>
      <p className="text-xs text-gray-500 mt-1 mb-4">
        El acompañante que la evidencia respalda (soporte, confianza y lift) — también se sugiere en el carrito antes de pagar.
      </p>
      <div className="grid sm:grid-cols-3 gap-4">
        {RECOMENDADOS.map(reco => (
          <div key={reco.nombre} className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow text-center">
            <div className={`h-24 rounded-xl bg-gradient-to-br ${reco.gradiente} flex items-center justify-center text-5xl mb-3`}>
              {reco.emoji}
            </div>
            <p className="text-sm font-semibold text-gray-800 truncate">{reco.nombre}</p>
            <p className="text-pier-verde-oscuro font-bold mt-0.5">${reco.precio}</p>
            <span className="inline-block text-[11px] bg-pier-arena text-pier-dorado-oscuro font-medium px-2.5 py-0.5 rounded-full mt-2">
              🧾 {reco.confianza}% lo acompañan
            </span>
            <button className="mt-3 w-full flex items-center justify-center gap-1 border border-pier-verde/50 text-pier-verde-oscuro hover:bg-pier-verde hover:text-white rounded-lg py-1.5 text-xs font-semibold transition-colors">
              <Plus size={13} /> Agregar
            </button>
          </div>
        ))}
      </div>
    </div>
  </div>
);

/** Calendario de demanda: cada día coloreado por nivel, con panel de detalle al hacer clic */
const VistaDemanda = () => {
  const [anio, setAnio] = useState(2026);
  const [mes, setMes] = useState(4); // arranca en Mayo 2026
  const [diaSeleccionado, setDiaSeleccionado] = useState('2026-05-10');
  const [vistaDesglose, setVistaDesglose] = useState<'categoria' | 'producto'>('categoria');

  const cambiarMes = (delta: number) => {
    const nueva = new Date(anio, mes + delta, 1);
    setAnio(nueva.getFullYear());
    setMes(nueva.getMonth());
  };

  const diasEnMes = new Date(anio, mes + 1, 0).getDate();
  const offsetInicio = (new Date(anio, mes, 1).getDay() + 6) % 7; // 0 = lunes, como el modelo

  const unidadesDia: number | undefined = PREDICCIONES[diaSeleccionado];
  const especialDia = fechaEspecialDe(diaSeleccionado);
  const desglose = unidadesDia === undefined
    ? []
    : (vistaDesglose === 'categoria' ? desglosePorCategoria(unidadesDia) : desglosePorProducto(unidadesDia));
  const maxDesglose = desglose.length > 0 ? Math.max(...desglose.map(f => f.unidades)) : 1;

  const textoFecha = (() => {
    const texto = new Date(`${diaSeleccionado}T12:00:00`).toLocaleDateString('es-MX', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  })();

  return (
    <div className="bg-gray-50 p-5 sm:p-8">
      <div className="grid lg:grid-cols-3 gap-5 items-start">
        {/* Calendario mensual */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
            <h4 className="font-bold text-gray-800 flex items-center gap-2">
              <CalendarDays size={17} className="text-pier-verde" /> Calendario de demanda
            </h4>
            <div className="flex items-center gap-1.5">
              <button onClick={() => cambiarMes(-1)} title="Mes anterior"
                className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-gray-500 hover:bg-pier-arena transition-colors">
                <ChevronLeft size={16} />
              </button>
              <span className="text-sm font-semibold text-gray-700 w-36 text-center">{NOMBRES_MES[mes]} {anio}</span>
              <button onClick={() => cambiarMes(1)} title="Mes siguiente"
                className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-gray-500 hover:bg-pier-arena transition-colors">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-1.5 mb-4">
            {NIVELES.map(n => (
              <span key={n.nivel} className="flex items-center gap-1.5 text-[11px] text-gray-600">
                <span className={`w-3 h-3 rounded ${CLASES_NIVEL[n.nivel]}`} /> {n.etiqueta}
              </span>
            ))}
            <span className="text-[11px] text-gray-600">⭐ Fecha especial</span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 mb-1.5">
            {DIAS_SEMANA.map(d => <span key={d} className="text-center text-[11px] font-bold text-gray-400">{d}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: offsetInicio }, (_, i) => <div key={`vacio-${i}`} />)}
            {Array.from({ length: diasEnMes }, (_, i) => {
              const dia = i + 1;
              const iso = fechaIso(anio, mes, dia);
              const unidades: number | undefined = PREDICCIONES[iso];
              const conPrediccion = unidades !== undefined;
              const seleccionado = iso === diaSeleccionado;
              return (
                <button key={iso} onClick={() => setDiaSeleccionado(iso)}
                  className={`relative rounded-xl px-1.5 py-2 text-left transition-all ${
                    conPrediccion ? CLASES_NIVEL[nivelDemanda(unidades)] : 'bg-white border border-gray-100 text-gray-400'
                  } ${seleccionado ? 'ring-2 ring-pier-verde-oscuro ring-offset-1' : 'hover:scale-[1.05]'}`}>
                  <span className="block text-xs font-bold leading-none">{dia}</span>
                  {fechaEspecialDe(iso) && <span className="absolute top-1 right-1 text-[9px]">⭐</span>}
                  <span className="block text-[10px] font-medium mt-1 leading-none">{conPrediccion ? `${unidades} u` : '—'}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Panel de detalle del día seleccionado */}
        <div className="bg-white rounded-2xl p-5 shadow-sm">
          <p className="text-sm font-bold text-gray-800">{textoFecha}</p>
          {especialDia && (
            <span className="inline-flex items-center gap-1.5 bg-gradient-to-r from-pier-dorado to-pier-dorado-oscuro text-white text-[11px] font-bold px-3 py-1.5 rounded-full mt-2">
              <Star size={11} fill="currentColor" /> {especialDia}
            </span>
          )}

          {unidadesDia === undefined ? (
            <p className="text-xs text-gray-400 mt-4">
              Sin predicción para este día: el modelo publica sus cortes conforme se acumulan ventas.
            </p>
          ) : (
            <>
              <div className="flex items-end gap-2 mt-3">
                <p className="text-4xl font-bold text-pier-verde-oscuro leading-none">{unidadesDia}</p>
                <p className="text-xs text-gray-500 mb-0.5">
                  unidades estimadas · demanda <b className="capitalize">{nivelDemanda(unidadesDia)}</b>
                </p>
              </div>

              <div className="flex gap-1.5 mt-4 mb-3">
                <button onClick={() => setVistaDesglose('categoria')}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                    vistaDesglose === 'categoria' ? 'bg-pier-verde text-white' : 'bg-pier-arena text-gray-600 hover:bg-pier-arena-oscuro/60'
                  }`}>
                  Por categoría
                </button>
                <button onClick={() => setVistaDesglose('producto')}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                    vistaDesglose === 'producto' ? 'bg-pier-verde text-white' : 'bg-pier-arena text-gray-600 hover:bg-pier-arena-oscuro/60'
                  }`}>
                  Por producto
                </button>
              </div>

              {vistaDesglose === 'producto' && (
                <p className="text-[10px] font-bold text-gray-400 tracking-wide mb-1.5">TOP PRODUCTOS ESTIMADOS</p>
              )}
              <div className="space-y-1.5">
                {desglose.map(fila => (
                  <div key={fila.nombre} className="flex items-center gap-2">
                    <span className="w-28 text-xs text-gray-600 truncate flex-shrink-0" title={fila.nombre}>{fila.nombre}</span>
                    <span className="w-6 text-xs font-bold text-pier-verde-oscuro text-right flex-shrink-0">{fila.unidades}</span>
                    <div className="flex-1 h-2 bg-pier-arena rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-pier-verde-claro to-pier-verde rounded-full"
                        style={{ width: `${Math.round((fila.unidades / maxDesglose) * 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-[11px] text-gray-500 mt-4 pt-3 border-t border-gray-100">
                Margen de error del modelo: ±7 unidades por categoría (MAE) · se reentrena con las ventas acumuladas.
              </p>
              <button className="mt-3 w-full flex items-center justify-center gap-2 bg-pier-verde hover:bg-pier-verde-oscuro text-white rounded-xl py-2.5 text-sm font-semibold transition-colors">
                <ClipboardList size={15} /> Generar plan de producción
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

/** Tarjetas de segmentos RFM en Reportes Gerenciales */
const VistaSegmentos = () => (
  <div className="bg-gray-50 p-5 sm:p-8">
    <div className="mb-5">
      <h4 className="font-bold text-gray-800 text-lg">Segmentos de clientes</h4>
      <p className="text-xs text-gray-500 mt-0.5">
        Análisis RFM (Recencia · Frecuencia · Monto) agrupado con K-Means · actualizado con cada corrida.
      </p>
    </div>

    <div className="grid sm:grid-cols-3 gap-4 mb-5">
      {SEGMENTOS.map(seg => (
        <div key={seg.nombre} className={`bg-white rounded-2xl p-5 shadow-sm border-t-4 ${seg.borde} hover:shadow-md transition-shadow`}>
          <div className="flex items-start justify-between gap-2">
            <h5 className="font-bold text-gray-800">{seg.emoji} {seg.nombre}</h5>
            <p className="text-2xl font-bold text-pier-verde-oscuro leading-none">
              {seg.clientes} <span className="text-[10px] font-normal text-gray-400">clientes</span>
            </p>
          </div>
          <div className="text-[13px] text-gray-600 leading-7 mt-2">
            Última compra hace <b className="text-gray-800">{seg.recencia}</b> en promedio<br />
            <b className="text-gray-800">{seg.pedidos}</b> por cliente<br />
            Gasto acumulado <b className="text-gray-800">{seg.gasto}</b> por cliente
          </div>
          <button className={`mt-4 w-full rounded-xl py-2.5 text-xs font-bold transition-colors ${seg.boton}`}>
            {seg.textoBoton}
          </button>
        </div>
      ))}
    </div>

    <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm">
      <h4 className="font-bold text-gray-800 mb-3">Composición de la cartera de clientes</h4>
      <div className="flex h-3.5 rounded-full overflow-hidden">
        {SEGMENTOS.map(seg => (
          <div key={seg.nombre} className={seg.barra} style={{ width: `${seg.porcentaje}%` }} />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 mt-3">
        {SEGMENTOS.map(seg => (
          <span key={seg.nombre} className="flex items-center gap-1.5 text-xs text-gray-600">
            <span className={`w-2.5 h-2.5 rounded ${seg.barra}`} /> {seg.nombre} {seg.porcentaje}%
          </span>
        ))}
      </div>
      <div className="mt-4 bg-pier-dorado-claro/30 border-l-4 border-pier-dorado rounded-r-xl px-4 py-3 text-xs text-gray-600">
        🎯 Cada botón conecta con <b>Gestión de Promociones</b> pre-llenando el público objetivo: lealtad para VIP,
        impulso de frecuencia para ocasionales y campaña de recuperación para inactivos.
      </div>
    </div>
  </div>
);

const VISTAS: Record<ClaveTab, () => React.ReactElement> = {
  recomendacion: VistaRecomendacion,
  demanda: VistaDemanda,
  segmentos: VistaSegmentos,
};

const MineriaDatos = () => {
  const [tabActiva, setTabActiva] = useState<ClaveTab>('recomendacion');

  const modulo = MODULOS.find(m => m.clave === tabActiva) ?? MODULOS[0];
  const Vista = VISTAS[modulo.clave];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2.5">
          <BrainCircuit size={26} className="text-purple-600" /> Minería de Datos
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Recomendaciones, predicción de demanda y segmentación de clientes calculadas sobre las ventas del sistema.
          Los colores siguen el tema activo del sitio.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {MODULOS.map(m => {
          const Icono = m.icono;
          const activa = m.clave === tabActiva;
          return (
            <button
              key={m.clave}
              onClick={() => setTabActiva(m.clave)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                activa
                  ? 'bg-[#2d1b4e] text-white shadow-lg shadow-purple-900/20'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-purple-300 hover:text-purple-700'
              }`}
            >
              <Icono size={16} className={activa ? 'text-purple-300' : ''} />
              {m.nombre}
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-x-6 gap-y-4">
          <div className="flex items-start gap-2.5">
            <FlaskConical size={16} className="text-purple-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-[10px] font-bold text-gray-400 tracking-wide">TÉCNICA</p>
              <p className="text-[13px] text-gray-700 mt-0.5">{modulo.tecnica}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Database size={16} className="text-purple-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-[10px] font-bold text-gray-400 tracking-wide">TABLAS DE ORIGEN</p>
              <p className="text-[13px] text-gray-700 mt-0.5 font-mono">{modulo.tablas}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Target size={16} className="text-purple-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-[10px] font-bold text-gray-400 tracking-wide">QUÉ PRODUCE</p>
              <p className="text-[13px] text-gray-700 mt-0.5">{modulo.objetivo}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <MonitorSmartphone size={16} className="text-purple-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-[10px] font-bold text-gray-400 tracking-wide">PANTALLAS DEL SISTEMA</p>
              <p className="text-[13px] text-gray-700 mt-0.5">{modulo.pantallas}</p>
            </div>
          </div>
        </div>
      </div>

      <MarcoNavegador ruta={modulo.ruta}>
        <Vista />
      </MarcoNavegador>
    </div>
  );
};

export default MineriaDatos;
