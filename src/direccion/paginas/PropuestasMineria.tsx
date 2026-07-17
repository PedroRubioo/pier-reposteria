import { useState } from 'react';
import {
  BrainCircuit, Sparkles, TrendingUp, Users, Database, Target,
  MonitorSmartphone, FlaskConical, Star, CalendarDays, Plus, type LucideIcon
} from 'lucide-react';

type ClaveTab = 'recomendacion' | 'demanda' | 'segmentos';

interface Propuesta {
  clave: ClaveTab;
  numero: number;
  nombre: string;
  icono: LucideIcon;
  tecnica: string;
  tablas: string;
  objetivo: string;
  destino: string;
  origenCifras: string;
  ruta: string;
}

const PROPUESTAS: Propuesta[] = [
  {
    clave: 'recomendacion',
    numero: 1,
    nombre: 'Recomendaciones',
    icono: Sparkles,
    tecnica: 'Sistema de recomendación · Reglas de asociación (Apriori)',
    tablas: 'tblpedidos + tblpedido_items',
    objetivo: 'Reglas {A} → {B} evaluadas con soporte, confianza y lift',
    destino: 'Detalle de producto y Carrito · módulo Cliente',
    origenCifras: 'Cifras ilustrativas del notebook (canastas simuladas etiquetadas)',
    ruta: '/producto/chocoflan',
  },
  {
    clave: 'demanda',
    numero: 2,
    nombre: 'Predicción de demanda',
    icono: TrendingUp,
    tecnica: 'Regresión · Lineal (supera al Random Forest en tendencia creciente)',
    tablas: 'tblpedidos + tblpedido_items + tblproductos + tblcategorias',
    objetivo: 'Predecir unidades_vendidas por categoría y día (valor continuo)',
    destino: 'Simulador de Producción · módulo Gerencia',
    origenCifras: 'Predicción real del modelo entrenado con las ventas del sistema (nov 2025 – abr 2026)',
    ruta: '/gerencia/prediccion',
  },
  {
    clave: 'segmentos',
    numero: 3,
    nombre: 'Segmentos de clientes',
    icono: Users,
    tecnica: 'Clustering · K-Means sobre análisis RFM (codo + dendrograma)',
    tablas: 'tblpedidos + tblusuarios',
    objetivo: 'Descubrir los grupos naturales: VIP, ocasionales e inactivos',
    destino: 'Reportes Gerenciales + Gestión de Promociones · módulo Gerencia',
    origenCifras: 'Cifras de la simulación del notebook (300 clientes etiquetados)',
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

interface FilaDemanda {
  categoria: string;
  unidades: number;
}

const DEMANDA: FilaDemanda[] = [
  { categoria: 'Cafetería', unidades: 31 },
  { categoria: 'Rebanadas', unidades: 27 },
  { categoria: 'Frappes', unidades: 25 },
  { categoria: 'De Temporada', unidades: 21 },
  { categoria: 'Pasteles', unidades: 19 },
  { categoria: 'Acompañamientos', unidades: 17 },
  { categoria: 'Mesa de Postres', unidades: 16 },
  { categoria: 'Cheesecakes', unidades: 11 },
  { categoria: 'Postres', unidades: 11 },
  { categoria: 'Pays', unidades: 10 },
];

const MAX_UNIDADES = Math.max(...DEMANDA.map(f => f.unidades));
const TOTAL_UNIDADES = DEMANDA.reduce((suma, f) => suma + f.unidades, 0);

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

/** Marco tipo navegador para que la vista previa se lea como una pantalla real del sistema */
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

/** Propuesta 1 · Página de detalle de producto del cliente con la sección de acompañantes */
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

/** Propuesta 2 · Simulador de Producción de gerencia alimentado por el modelo de regresión */
const VistaDemanda = () => (
  <div className="bg-gray-50 p-5 sm:p-8">
    <div className="flex flex-wrap items-center gap-3 mb-5">
      <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700">
        <CalendarDays size={15} className="text-pier-verde" /> Domingo, 10 de mayo de 2026
      </div>
      <span className="flex items-center gap-1.5 bg-gradient-to-r from-pier-dorado to-pier-dorado-oscuro text-white text-xs font-bold px-4 py-2 rounded-full">
        <Star size={12} fill="currentColor" /> Fecha especial: Día de las Madres
      </span>
      <button className="px-5 py-2.5 bg-pier-verde hover:bg-pier-verde-oscuro text-white rounded-xl text-sm font-semibold transition-colors">
        Predecir demanda
      </button>
    </div>

    <div className="grid sm:grid-cols-3 gap-4 mb-5">
      <div className="bg-white rounded-2xl p-4 shadow-sm">
        <p className="text-3xl font-bold text-pier-verde-oscuro">{TOTAL_UNIDADES}</p>
        <p className="text-xs text-gray-500 mt-1">Unidades totales estimadas</p>
      </div>
      <div className="bg-white rounded-2xl p-4 shadow-sm">
        <p className="text-3xl font-bold text-pier-verde-oscuro">± 7</p>
        <p className="text-xs text-gray-500 mt-1">Margen de error (MAE del modelo)</p>
      </div>
      <div className="bg-white rounded-2xl p-4 shadow-sm">
        <p className="text-3xl font-bold text-pier-verde-oscuro">R² 0.47</p>
        <p className="text-xs text-gray-500 mt-1">Regresión Lineal · reentrenable</p>
      </div>
    </div>

    <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm">
      <h4 className="font-bold text-gray-800">Unidades estimadas por categoría</h4>
      <p className="text-xs text-gray-500 mt-0.5 mb-4">
        Variables de calendario: día de la semana, quincena, días para la fecha especial y tendencia de crecimiento.
      </p>
      <div className="space-y-2.5">
        {DEMANDA.map(fila => (
          <div key={fila.categoria} className="flex items-center gap-3">
            <span className="w-36 text-sm text-gray-600 truncate flex-shrink-0">{fila.categoria}</span>
            <span className="w-8 text-sm font-bold text-pier-verde-oscuro text-right flex-shrink-0">{fila.unidades}</span>
            <div className="flex-1 h-2.5 bg-pier-arena rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-pier-verde-claro to-pier-verde rounded-full"
                style={{ width: `${Math.round((fila.unidades / MAX_UNIDADES) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>

    <div className="mt-4 bg-pier-dorado-claro/30 border-l-4 border-pier-dorado rounded-r-xl px-4 py-3 text-xs text-gray-600">
      💡 Predicción del modelo entrenado con las ventas reales del sistema. Conforme se acumulen ventas de festividades,
      la estimación de los picos se ajustará con cada reentrenamiento.
    </div>
  </div>
);

/** Propuesta 3 · Tarjetas de segmentos RFM en Reportes Gerenciales */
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

const PropuestasMineria = () => {
  const [tabActiva, setTabActiva] = useState<ClaveTab>('recomendacion');

  const propuesta = PROPUESTAS.find(p => p.clave === tabActiva) ?? PROPUESTAS[0];
  const Vista = VISTAS[propuesta.clave];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2.5">
          <BrainCircuit size={26} className="text-purple-600" /> Propuestas de Minería de Datos
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Vista previa de los 3 módulos de minería sobre la base real de Pier y dónde se integrará cada uno.
          Los colores siguen el tema activo del sitio.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {PROPUESTAS.map(p => {
          const Icono = p.icono;
          const activa = p.clave === tabActiva;
          return (
            <button
              key={p.clave}
              onClick={() => setTabActiva(p.clave)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                activa
                  ? 'bg-[#2d1b4e] text-white shadow-lg shadow-purple-900/20'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-purple-300 hover:text-purple-700'
              }`}
            >
              <Icono size={16} className={activa ? 'text-purple-300' : ''} />
              {p.nombre}
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${activa ? 'bg-white/15 text-purple-200' : 'bg-purple-50 text-purple-600'}`}>
                P{p.numero}
              </span>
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
              <p className="text-[13px] text-gray-700 mt-0.5">{propuesta.tecnica}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Database size={16} className="text-purple-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-[10px] font-bold text-gray-400 tracking-wide">TABLAS DE ORIGEN</p>
              <p className="text-[13px] text-gray-700 mt-0.5 font-mono">{propuesta.tablas}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Target size={16} className="text-purple-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-[10px] font-bold text-gray-400 tracking-wide">QUÉ PRODUCE</p>
              <p className="text-[13px] text-gray-700 mt-0.5">{propuesta.objetivo}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <MonitorSmartphone size={16} className="text-purple-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-[10px] font-bold text-gray-400 tracking-wide">SE INTEGRA EN</p>
              <p className="text-[13px] text-gray-700 mt-0.5">{propuesta.destino}</p>
            </div>
          </div>
        </div>
        <p className="text-[11px] text-gray-400 mt-4 pt-3 border-t border-gray-100">
          Origen de las cifras mostradas: {propuesta.origenCifras}.
        </p>
      </div>

      <MarcoNavegador ruta={propuesta.ruta}>
        <Vista />
      </MarcoNavegador>
    </div>
  );
};

export default PropuestasMineria;
