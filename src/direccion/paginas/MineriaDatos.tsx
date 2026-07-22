import { useState } from 'react';
import {
  BrainCircuit, Sparkles, Users, Database, Target, MonitorSmartphone,
  FlaskConical, Plus, AlertTriangle, Phone, type LucideIcon
} from 'lucide-react';

type ClaveTab = 'recomendacion' | 'cancelacion' | 'segmentos';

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
    tecnica: 'Filtrado colaborativo ítem-ítem · similitud coseno ponderada por cantidad (Apriori entrará cuando existan tickets multi-producto)',
    tablas: 'tblpedidos + tblpedido_items + tblusuarios',
    objetivo: 'Top de productos afines con su % de afinidad, calculado del historial real de compras',
    pantallas: 'Detalle de producto y Carrito · módulo Cliente',
    ruta: '/producto/chocoflan',
  },
  {
    clave: 'cancelacion',
    nombre: 'Predicción de cancelación',
    icono: AlertTriangle,
    tecnica: 'Clasificación binaria (cancelado / no cancelado) · puntaje logístico con pesos iniciales, reemplazables por coeficientes entrenados',
    tablas: 'tblpedidos + tblusuarios',
    objetivo: 'Probabilidad de cancelación por pedido, con los factores que la explican',
    pantallas: 'Gestión de Pedidos · módulo Empleado',
    ruta: '/empleado/pedidos',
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

// Afinidades reales del sistema (salida del endpoint de recomendaciones
// para Chocoflan al momento de documentar esta pantalla)
interface Recomendado {
  emoji: string;
  nombre: string;
  afinidad: number;
  gradiente: string;
}

const RECOMENDADOS: Recomendado[] = [
  { emoji: '🥕', nombre: 'Cake Bites Zanahoria 24pz', afinidad: 97, gradiente: 'from-pier-dorado-claro to-pier-dorado' },
  { emoji: '🍫', nombre: 'Brownies', afinidad: 97, gradiente: 'from-pier-arena to-pier-arena-oscuro' },
  { emoji: '🎂', nombre: 'Pastel Doble Chocolate', afinidad: 97, gradiente: 'from-pier-verde-claro/50 to-pier-verde-claro' },
];

// Ejemplos calculados con la función real del clasificador
// (utils/riesgoCancelacion del backend) sobre tres perfiles de pedido
interface EjemploRiesgo {
  numero: string;
  perfil: string;
  probabilidad: number;
  nivel: 'bajo' | 'medio' | 'alto';
  factores: string[];
}

const EJEMPLOS_RIESGO: EjemploRiesgo[] = [
  { numero: 'PIER-260722-1041', perfil: 'Cliente frecuente · recoge en sucursal · monto chico', probabilidad: 6, nivel: 'bajo', factores: [] },
  { numero: 'PIER-260722-1044', perfil: 'Cliente con 2 pedidos previos · monto medio', probabilidad: 33, nivel: 'medio', factores: ['Cliente con 2 pedidos previos', 'Monto medio'] },
  { numero: 'PIER-260722-1047', perfil: 'Cliente nuevo · monto alto · envío a domicilio', probabilidad: 69, nivel: 'alto', factores: ['Cliente sin pedidos previos', 'Monto alto ($950)', 'Envío a domicilio'] },
];

const ESTILO_NIVEL: Record<EjemploRiesgo['nivel'], { chip: string; dot: string; borde: string }> = {
  bajo: { chip: 'bg-pier-verde/10 text-pier-verde-oscuro', dot: 'bg-pier-verde', borde: 'border-pier-verde/30' },
  medio: { chip: 'bg-pier-dorado/15 text-pier-dorado-oscuro', dot: 'bg-pier-dorado', borde: 'border-pier-dorado/40' },
  alto: { chip: 'bg-red-50 text-red-600', dot: 'bg-red-500', borde: 'border-red-200' },
};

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
          FILTRADO COLABORATIVO · ÍTEM-ÍTEM
        </span>
      </div>
      <p className="text-xs text-gray-500 mt-1 mb-4">
        Afinidades reales calculadas del historial de compras — también se sugiere en el carrito antes de pagar.
      </p>
      <div className="grid sm:grid-cols-3 gap-4">
        {RECOMENDADOS.map(reco => (
          <div key={reco.nombre} className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow text-center">
            <div className={`h-24 rounded-xl bg-gradient-to-br ${reco.gradiente} flex items-center justify-center text-5xl mb-3`}>
              {reco.emoji}
            </div>
            <p className="text-sm font-semibold text-gray-800 truncate">{reco.nombre}</p>
            <span className="inline-block text-[11px] bg-pier-arena text-pier-dorado-oscuro font-medium px-2.5 py-0.5 rounded-full mt-2">
              {reco.afinidad}% de afinidad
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

/** Semáforo de riesgo de cancelación en Gestión de Pedidos */
const VistaCancelacion = () => (
  <div className="bg-gray-50 p-5 sm:p-8">
    <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
      <h4 className="font-bold text-gray-800 text-lg">Gestión de Pedidos · pedidos entrantes</h4>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
        <span className="flex items-center gap-1.5 text-[11px] text-gray-600"><span className="w-3 h-3 rounded bg-pier-verde" /> Bajo · menos de 30%</span>
        <span className="flex items-center gap-1.5 text-[11px] text-gray-600"><span className="w-3 h-3 rounded bg-pier-dorado" /> Medio · 30–60%</span>
        <span className="flex items-center gap-1.5 text-[11px] text-gray-600"><span className="w-3 h-3 rounded bg-red-500" /> Alto · más de 60%</span>
      </div>
    </div>

    <div className="space-y-3">
      {EJEMPLOS_RIESGO.map(ej => (
        <div key={ej.numero} className={`bg-white rounded-xl border ${ESTILO_NIVEL[ej.nivel].borde} shadow-sm p-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className={`w-3 h-3 rounded-full flex-shrink-0 ${ESTILO_NIVEL[ej.nivel].dot}`} />
              <div className="min-w-0">
                <p className="font-bold text-gray-800 text-sm">{ej.numero}</p>
                <p className="text-xs text-gray-500 truncate">{ej.perfil}</p>
              </div>
            </div>
            <span className={`text-xs px-2.5 py-1 rounded-full font-semibold flex items-center gap-1.5 ${ESTILO_NIVEL[ej.nivel].chip}`}>
              <span className={`w-2 h-2 rounded-full ${ESTILO_NIVEL[ej.nivel].dot}`} /> Riesgo de cancelación: {ej.probabilidad}%
            </span>
          </div>
          {ej.factores.length > 0 && (
            <p className="text-xs text-gray-500 mt-2 ml-6">{ej.factores.join(' · ')}</p>
          )}
          {ej.nivel === 'alto' && (
            <p className="text-xs font-semibold text-red-600 mt-1.5 ml-6 flex items-center gap-1.5">
              <Phone size={12} /> Sugerencia: confirmar por teléfono antes de preparar.
            </p>
          )}
        </div>
      ))}
    </div>

    <div className="mt-4 bg-pier-dorado-claro/30 border-l-4 border-pier-dorado rounded-r-xl px-4 py-3 text-xs text-gray-600">
      💡 Las variables de cada pedido (monto, items, hora, día, historial y cancelaciones del cliente) se extraen
      en vivo de la base de datos; los ejemplos de arriba son salidas de la función real del clasificador.
    </div>
  </div>
);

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
  cancelacion: VistaCancelacion,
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
          Recomendaciones, predicción de cancelación y segmentación de clientes calculadas sobre los datos reales del sistema.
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
