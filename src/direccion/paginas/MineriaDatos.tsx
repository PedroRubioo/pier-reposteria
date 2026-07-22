import { useState, useEffect, useCallback } from 'react';
import { BrainCircuit, Database, Target, MonitorSmartphone, FlaskConical, RefreshCw, Users } from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Segmentación calculada en vivo por el backend (RFM extendido + K-Means)
interface Segmento {
  nombre: string;
  clientes: number;
  porcentaje: number;
  recencia_prom: number;
  frecuencia_prom: number;
  monto_prom: number;
  ticket_prom: number;
  prod_dist_prom: number;
}

interface EstiloSegmento {
  emoji: string;
  borde: string;
  barra: string;
  boton: string;
  textoBoton: string;
}

const ESTILOS_SEGMENTO: Record<string, EstiloSegmento> = {
  'Clientes VIP': {
    emoji: '💎', borde: 'border-t-pier-verde', barra: 'bg-pier-verde',
    boton: 'bg-pier-verde hover:bg-pier-verde-oscuro text-white',
    textoBoton: 'Crear promoción para este segmento',
  },
  'Ocasionales': {
    emoji: '🛍️', borde: 'border-t-pier-dorado', barra: 'bg-pier-dorado',
    boton: 'bg-pier-dorado hover:bg-pier-dorado-oscuro text-white',
    textoBoton: 'Crear promoción para este segmento',
  },
  'Inactivos': {
    emoji: '😴', borde: 'border-t-gray-300', barra: 'bg-gray-300',
    boton: 'bg-gray-100 hover:bg-gray-200 text-gray-600',
    textoBoton: 'Campaña «te extrañamos»',
  },
};

const MineriaDatos = () => {
  const [segmentos, setSegmentos] = useState<Segmento[]>([]);
  const [totalClientes, setTotalClientes] = useState(0);
  const [cargando, setCargando] = useState(true);

  const cargarSegmentos = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargando(true);
    try {
      const res = await fetch(`${API_URL}/api/segmentos-clientes`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` },
      });
      const data = await res.json();
      if (data.success) {
        setSegmentos(data.segmentos);
        setTotalClientes(data.total_clientes);
      }
    } catch { /* la vista muestra el último dato disponible */ }
    finally { setCargando(false); }
  }, []);

  useEffect(() => { cargarSegmentos(); }, [cargarSegmentos]);

  // Datos al momento: la segmentación se recalcula sola sin recargar
  useAutoRefresh(() => cargarSegmentos(true), 60000);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2.5">
          <BrainCircuit size={26} className="text-purple-600" /> Minería de Datos
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Segmentación de clientes por su comportamiento real de compra, calculada en vivo de la base de datos.
          Los colores siguen el tema activo del sitio.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-x-6 gap-y-4">
          <div className="flex items-start gap-2.5">
            <FlaskConical size={16} className="text-purple-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-[10px] font-bold text-gray-400 tracking-wide">TÉCNICA</p>
              <p className="text-[13px] text-gray-700 mt-0.5">
                K-Means sobre RFM extendido (recencia, frecuencia, monto + ticket_prom, antiguedad, prod_dist) · codo + dendrograma
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Database size={16} className="text-purple-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-[10px] font-bold text-gray-400 tracking-wide">TABLAS DE ORIGEN</p>
              <p className="text-[13px] text-gray-700 mt-0.5 font-mono">tblpedidos + tblusuarios + tblpedido_items</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Target size={16} className="text-purple-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-[10px] font-bold text-gray-400 tracking-wide">QUÉ PRODUCE</p>
              <p className="text-[13px] text-gray-700 mt-0.5">Los grupos naturales de clientes: VIP, ocasionales e inactivos</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <MonitorSmartphone size={16} className="text-purple-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-[10px] font-bold text-gray-400 tracking-wide">PANTALLAS DEL SISTEMA</p>
              <p className="text-[13px] text-gray-700 mt-0.5">Minería de Datos · Dirección General — conecta con Gestión de Promociones</p>
            </div>
          </div>
        </div>
      </div>

      {cargando ? (
        <div className="flex items-center justify-center py-20">
          <RefreshCw size={32} className="animate-spin text-purple-600" />
        </div>
      ) : segmentos.length === 0 ? (
        <div className="bg-white rounded-xl py-16 text-center border border-gray-100">
          <Users size={48} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-semibold text-gray-500">Aún no hay clientes con compras para segmentar</h3>
          <p className="text-sm text-gray-400 mt-1">Cuando existan pedidos de clientes, los segmentos aparecerán aquí solos.</p>
        </div>
      ) : (
        <>
          <div>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-bold text-gray-800 text-lg">Segmentos de clientes</h3>
              <span className="text-xs text-gray-500">{totalClientes} cliente{totalClientes !== 1 ? 's' : ''} analizados · se recalcula solo</span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5 mb-4">
              Análisis RFM extendido: recencia, frecuencia y monto, más ticket promedio, antigüedad y productos distintos por cliente.
            </p>

            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {segmentos.map((seg, idx) => {
                const estilo = ESTILOS_SEGMENTO[seg.nombre] ?? ESTILOS_SEGMENTO['Ocasionales'];
                return (
                  <div key={`${seg.nombre}-${idx}`} className={`bg-white rounded-2xl p-5 shadow-sm border-t-4 ${estilo.borde} hover:shadow-md transition-shadow`}>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-gray-800">{estilo.emoji} {seg.nombre}</h4>
                      <p className="text-2xl font-bold text-pier-verde-oscuro leading-none">
                        {seg.clientes} <span className="text-[10px] font-normal text-gray-400">cliente{seg.clientes !== 1 ? 's' : ''}</span>
                      </p>
                    </div>
                    <div className="text-[13px] text-gray-600 leading-7 mt-2">
                      Última compra hace <b className="text-gray-800">{seg.recencia_prom} días</b> en promedio<br />
                      <b className="text-gray-800">{seg.frecuencia_prom.toLocaleString('es-MX')} pedidos</b> por cliente<br />
                      Gasto acumulado <b className="text-gray-800">${seg.monto_prom.toLocaleString('es-MX')}</b> por cliente
                    </div>
                    <p className="text-[11px] text-gray-400 mt-1.5">
                      Ticket promedio ${seg.ticket_prom.toLocaleString('es-MX')} · {seg.prod_dist_prom} productos distintos
                    </p>
                    <button className={`mt-4 w-full rounded-xl py-2.5 text-xs font-bold transition-colors ${estilo.boton}`}>
                      {estilo.textoBoton}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm">
            <h3 className="font-bold text-gray-800 mb-3">Composición de la cartera de clientes</h3>
            <div className="flex h-3.5 rounded-full overflow-hidden">
              {segmentos.map((seg, idx) => {
                const estilo = ESTILOS_SEGMENTO[seg.nombre] ?? ESTILOS_SEGMENTO['Ocasionales'];
                return <div key={`${seg.nombre}-${idx}`} className={estilo.barra} style={{ width: `${seg.porcentaje}%` }} />;
              })}
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1 mt-3">
              {segmentos.map((seg, idx) => {
                const estilo = ESTILOS_SEGMENTO[seg.nombre] ?? ESTILOS_SEGMENTO['Ocasionales'];
                return (
                  <span key={`${seg.nombre}-${idx}`} className="flex items-center gap-1.5 text-xs text-gray-600">
                    <span className={`w-2.5 h-2.5 rounded ${estilo.barra}`} /> {seg.nombre} {seg.porcentaje}%
                  </span>
                );
              })}
            </div>
            <div className="mt-4 bg-pier-dorado-claro/30 border-l-4 border-pier-dorado rounded-r-xl px-4 py-3 text-xs text-gray-600">
              🎯 Cada botón conecta con <b>Gestión de Promociones</b> pre-llenando el público objetivo: lealtad para VIP,
              impulso de frecuencia para ocasionales y campaña de recuperación para inactivos.
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default MineriaDatos;
