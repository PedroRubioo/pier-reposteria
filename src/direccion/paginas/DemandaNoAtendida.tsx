import { useState, useEffect, useCallback } from 'react';
import { SearchX, PackageX, Search, TrendingDown, Lightbulb, Clock } from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface ProductoAgotado {
  id: number;
  nombre: string;
  precio: number;
  stock_online: number;
  categoria: string;
  clics: number;
  ultimo_clic: string;
}

interface Busqueda {
  texto: string;
  veces: number;
  ultima?: string;
}

interface Resumen {
  busquedas: number;
  busquedas_sin_resultado: number;
  clics_agotados: number;
  agotados_ahora: number;
  venta_perdida_estimada: number;
}

const haceCuanto = (fecha: string | null) => {
  if (!fecha) return '';
  const h = Math.floor((Date.now() - new Date(fecha).getTime()) / 3600000);
  if (h < 1) return 'hace minutos';
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  return `hace ${d} día${d > 1 ? 's' : ''}`;
};

const DemandaNoAtendida = () => {
  const [dias, setDias] = useState(90);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [agotados, setAgotados] = useState<ProductoAgotado[]>([]);
  const [sinResultado, setSinResultado] = useState<Busqueda[]>([]);
  const [masBuscado, setMasBuscado] = useState<Busqueda[]>([]);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargando(true);
    try {
      const res = await fetch(`${API_URL}/api/demanda-no-atendida?dias=${dias}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` },
      });
      const data = await res.json();
      if (data.success) {
        setResumen(data.resumen);
        setAgotados(data.agotados);
        setSinResultado(data.sin_resultado);
        setMasBuscado(data.mas_buscado);
      }
    } catch { /* conserva el último dato */ }
    finally { setCargando(false); }
  }, [dias]);

  useEffect(() => { cargar(); }, [cargar]);
  useAutoRefresh(() => cargar(true), 60000);

  const maxClics = agotados.length > 0 ? agotados[0].clics : 1;
  const maxVeces = sinResultado.length > 0 ? sinResultado[0].veces : 1;

  if (cargando) {
    return (
      <div className="space-y-6">
        <div className="h-16 esqueleto" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="h-28 esqueleto" /><div className="h-28 esqueleto" /><div className="h-28 esqueleto" /><div className="h-28 esqueleto" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6"><div className="h-80 esqueleto" /><div className="h-80 esqueleto" /></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Demanda no atendida"
        subtitulo="Qué buscó la gente y no tuvimos"
        icono={SearchX}
        acento="bg-purple-100 text-purple-700"
        acciones={
          <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1">
            {[30, 90, 365].map(d => (
              <button key={d} onClick={() => setDias(d)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all presionable ${dias === d ? 'bg-[#2d1b4e] text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                {d === 365 ? '1 año' : `${d} días`}
              </button>
            ))}
          </div>
        }
      />

      {resumen && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lista-escalonada">
          {[
            { icon: TrendingDown, val: `$${resumen.venta_perdida_estimada.toLocaleString('es-MX')}`, label: 'Venta perdida estimada', color: 'bg-red-50 text-red-600' },
            { icon: PackageX, val: resumen.clics_agotados, label: 'Clics en productos agotados', color: 'bg-amber-50 text-amber-600' },
            { icon: SearchX, val: resumen.busquedas_sin_resultado, label: 'Búsquedas sin resultado', color: 'bg-purple-50 text-purple-600' },
            { icon: Search, val: resumen.busquedas, label: 'Búsquedas totales', color: 'bg-blue-50 text-blue-600' },
          ].map((k, i) => (
            <div key={i} className="tarjeta-admin tarjeta-admin-hover p-5">
              <div className={`w-10 h-10 ${k.color.split(' ')[0]} rounded-lg flex items-center justify-center mb-3`}>
                <k.icon size={20} className={k.color.split(' ')[1]} />
              </div>
              <p className="text-2xl font-bold text-gray-800">{k.val}</p>
              <p className="text-xs text-gray-500 mt-1">{k.label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Productos agotados con interés */}
        <div className="tarjeta-admin p-5 anim-aparicion">
          <h3 className="font-bold text-gray-800 mb-1">Lo querían y no había</h3>
          <p className="text-xs text-gray-500 mb-4">Productos que la gente intentó comprar estando agotados. Estos son los que conviene producir más.</p>
          {agotados.length === 0 ? (
            <div className="text-center py-10">
              <PackageX size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="text-sm text-gray-500 font-medium">Aún sin registros</p>
              <p className="text-xs text-gray-400 mt-1">Se irá llenando conforme los clientes toquen productos agotados en el catálogo.</p>
            </div>
          ) : (
            <div className="space-y-2.5 lista-escalonada">
              {agotados.map(p => (
                <div key={p.id} className="flex items-center gap-3">
                  <div className="w-40 flex-shrink-0 min-w-0">
                    <p className="text-sm text-gray-700 truncate" title={p.nombre}>{p.nombre}</p>
                    <p className="text-[10px] text-gray-400">{p.categoria} · {haceCuanto(p.ultimo_clic)}</p>
                  </div>
                  <span className="w-8 text-sm font-bold text-red-600 text-right flex-shrink-0">{p.clics}</span>
                  <div className="flex-1 h-2.5 bg-pier-arena rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-pier-dorado to-pier-dorado-oscuro rounded-full"
                      style={{ width: `${Math.round((p.clics / maxClics) * 100)}%` }} />
                  </div>
                  <span className="w-16 text-[11px] text-gray-500 text-right flex-shrink-0">
                    ${Math.round(p.clics * p.precio).toLocaleString('es-MX')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Búsquedas sin resultado */}
        <div className="tarjeta-admin p-5 anim-aparicion">
          <h3 className="font-bold text-gray-800 mb-1">Lo buscaron y no existe</h3>
          <p className="text-xs text-gray-500 mb-4">Términos que no encontraron nada. Son ideas de productos nuevos que la gente ya está pidiendo.</p>
          {sinResultado.length === 0 ? (
            <div className="text-center py-10">
              <SearchX size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="text-sm text-gray-500 font-medium">Aún sin registros</p>
              <p className="text-xs text-gray-400 mt-1">Se llenará con lo que la gente escriba en el buscador del catálogo.</p>
            </div>
          ) : (
            <div className="space-y-2.5 lista-escalonada">
              {sinResultado.map(b => (
                <div key={b.texto} className="flex items-center gap-3">
                  <span className="w-40 text-sm text-gray-700 truncate flex-shrink-0" title={b.texto}>«{b.texto}»</span>
                  <span className="w-8 text-sm font-bold text-purple-600 text-right flex-shrink-0">{b.veces}</span>
                  <div className="flex-1 h-2.5 bg-pier-arena rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-purple-300 to-purple-500 rounded-full"
                      style={{ width: `${Math.round((b.veces / maxVeces) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {masBuscado.length > 0 && (
            <div className="mt-5 pt-4 border-t border-gray-100">
              <p className="text-[11px] font-bold text-gray-400 tracking-wide mb-2 flex items-center gap-1.5">
                <Clock size={11} /> LO MÁS BUSCADO (SÍ EXISTE)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {masBuscado.map(b => (
                  <span key={b.texto} className="text-[11px] bg-pier-arena text-gray-600 px-2.5 py-1 rounded-full">
                    {b.texto} <b className="text-gray-800">{b.veces}</b>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="tarjeta-admin p-5 flex items-start gap-3">
        <Lightbulb size={18} className="text-pier-dorado flex-shrink-0 mt-0.5" />
        <p className="text-sm text-gray-600">
          {resumen && resumen.agotados_ahora > 0
            ? <>Ahora mismo hay <b>{resumen.agotados_ahora} producto{resumen.agotados_ahora !== 1 ? 's' : ''} agotado{resumen.agotados_ahora !== 1 ? 's' : ''}</b> en el catálogo. Cada persona que lo toca queda registrada aquí.</>
            : <>Todo el catálogo tiene existencias ahora mismo. Cuando algo se agote, el catálogo lo mostrará marcado y registrará a quién le interesó.</>}
        </p>
      </div>
    </div>
  );
};

export default DemandaNoAtendida;
