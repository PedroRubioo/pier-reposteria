import { useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { RefreshCw, Users } from 'lucide-react';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import EstadoVacio from '../../components/admin/EstadoVacio';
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

interface RespuestaSegmentos {
  success?: boolean;
  message?: string;
  segmentos?: Segmento[];
  total_clientes?: number;
  segmentacion_preliminar?: boolean;
}

interface Nivel {
  /** Tono del nivel: una sola tonalidad oliva, del más valioso al más dormido */
  color: string;
  descripcion: string;
}

// Cómo nombra el backend cada grupo (routes/segmentosRoutes.js): Inactivos
// es el de compra más lejana; VIP, entre los demás, el de más gasto y
// frecuencia; Ocasionales, el resto
const NIVELES: Record<string, Nivel> = {
  'Clientes VIP': { color: 'bg-oliva-700', descripcion: 'Compran más seguido y gastan más.' },
  'Ocasionales': { color: 'bg-oliva-500', descripcion: 'Compran de vez en cuando.' },
  'Inactivos': { color: 'bg-oliva-300', descripcion: 'Llevan más tiempo sin comprar.' },
};

const nivelDe = (nombre: string): Nivel => NIVELES[nombre] ?? NIVELES['Ocasionales'];

const pesos = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });
const numero = (valor: number) => valor.toLocaleString('es-MX');
const haceDias = (dias: number) => (dias <= 0 ? 'Hoy' : `Hace ${numero(dias)} ${dias === 1 ? 'día' : 'días'}`);

const SIN_CONEXION = 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';

const Esqueleto = () => (
  <div role="status" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
    <span className="sr-only">Calculando segmentos…</span>
    {[0, 1, 2].map((tarjeta) => (
      <div key={tarjeta} className="tarjeta-admin space-y-3 p-5" aria-hidden="true">
        <div className="h-4 w-32 rounded bg-stone-100" />
        <div className="h-8 w-24 rounded bg-stone-100" />
        <div className="h-24 rounded bg-stone-100" />
      </div>
    ))}
  </div>
);

// Segmentos de clientes (contrato §3, antes "Minería de datos"): el mismo
// cálculo del servidor, con los niveles en una sola tonalidad oliva
const MineriaDatos = () => {
  const [segmentos, setSegmentos] = useState<Segmento[]>([]);
  const [totalClientes, setTotalClientes] = useState(0);
  const [preliminar, setPreliminar] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  /** Ya hubo una respuesta buena: un refresco fallido conserva lo último que se vio */
  const cargado = useRef(false);

  const cargarSegmentos = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCargando(true);
      setError(null);
    }
    try {
      const res = await fetch(`${API_URL}/api/segmentos-clientes`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` },
      });
      const data = (await res.json().catch(() => null)) as RespuestaSegmentos | null;
      if (data?.success) {
        setSegmentos(data.segmentos ?? []);
        setTotalClientes(data.total_clientes ?? 0);
        setPreliminar(data.segmentacion_preliminar === true);
        setError(null);
        cargado.current = true;
      } else if (!silencioso || !cargado.current) {
        setError(data?.message || 'No se pudieron calcular los segmentos.');
      }
    } catch {
      if (!silencioso || !cargado.current) setError(SIN_CONEXION);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargarSegmentos(); }, [cargarSegmentos]);

  // Datos al momento: la segmentación se recalcula sola sin recargar
  useAutoRefresh(() => cargarSegmentos(true), 60000);

  let contenido: ReactNode;
  if (cargando) {
    contenido = <Esqueleto />;
  } else if (error) {
    contenido = (
      <Aviso
        tono="error"
        titulo="No se pudieron cargar los segmentos"
        accion={<Boton variante="secundario" icono={RefreshCw} onClick={() => void cargarSegmentos()}>Reintentar</Boton>}
      >
        {error}
      </Aviso>
    );
  } else if (segmentos.length === 0) {
    contenido = (
      <div className="tarjeta-admin">
        <EstadoVacio
          icono={Users}
          titulo="Aún no hay clientes con compras para segmentar"
          descripcion="Cuando existan pedidos de clientes, los segmentos aparecerán aquí solos."
        />
      </div>
    );
  } else {
    contenido = (
      <>
        {preliminar && (
          <Aviso tono="info" titulo="Segmentación preliminar">
            Los grupos todavía se parecen mucho entre sí; se irán separando conforme crezca la clientela.
          </Aviso>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {segmentos.map((seg, idx) => {
            const nivel = nivelDe(seg.nombre);
            return (
              <article key={`${seg.nombre}-${idx}`} aria-labelledby={`segmento-${idx}`} className="tarjeta-admin p-5">
                <h2 id={`segmento-${idx}`} className="flex items-center gap-2 text-[15px] font-semibold text-stone-900">
                  <span aria-hidden="true" className={`h-2.5 w-2.5 flex-shrink-0 rounded-sm ${nivel.color}`} />
                  {seg.nombre}
                </h2>
                <p className="mt-1 text-sm text-stone-500">{nivel.descripcion}</p>
                <p className="mt-4 text-[1.75rem] font-semibold leading-tight tabular-nums text-stone-900">
                  {numero(seg.clientes)}
                  <span className="ml-1.5 text-sm font-normal text-stone-500">
                    {seg.clientes === 1 ? 'cliente' : 'clientes'} · {seg.porcentaje} %
                  </span>
                </p>
                <dl className="mt-4 divide-y divide-stone-100 border-t border-stone-100 text-sm">
                  <div className="flex items-baseline justify-between gap-4 py-2">
                    <dt className="text-stone-500">Última compra, en promedio</dt>
                    <dd className="text-right tabular-nums text-stone-900">{haceDias(seg.recencia_prom)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 py-2">
                    <dt className="text-stone-500">Pedidos por cliente</dt>
                    <dd className="text-right tabular-nums text-stone-900">{numero(seg.frecuencia_prom)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 py-2">
                    <dt className="text-stone-500">Gasto acumulado por cliente</dt>
                    <dd className="text-right tabular-nums text-stone-900">{pesos.format(seg.monto_prom)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 py-2">
                    <dt className="text-stone-500">Ticket promedio</dt>
                    <dd className="text-right tabular-nums text-stone-900">{pesos.format(seg.ticket_prom)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 pt-2">
                    <dt className="text-stone-500">Productos distintos por cliente</dt>
                    <dd className="text-right tabular-nums text-stone-900">{numero(seg.prod_dist_prom)}</dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>

        <section aria-labelledby="composicion-cartera" className="tarjeta-admin p-5 sm:p-6">
          <h2 id="composicion-cartera" className="text-[15px] font-semibold text-stone-900">Composición de la cartera de clientes</h2>
          <p className="mt-1 text-sm text-stone-500">
            Qué parte de tus {numero(totalClientes)} {totalClientes === 1 ? 'cliente' : 'clientes'} con compras está en cada segmento.
          </p>
          <div
            role="img"
            aria-label={segmentos.map((seg) => `${seg.nombre}: ${seg.porcentaje} %`).join(', ')}
            className="mt-4 flex h-3 overflow-hidden rounded-full bg-stone-100"
          >
            {segmentos.map((seg, idx) => (
              <div
                key={`${seg.nombre}-${idx}`}
                className={`h-full border-l-2 border-white first:border-l-0 ${nivelDe(seg.nombre).color}`}
                style={{ width: `${seg.porcentaje}%` }}
              />
            ))}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-stone-600">
            {segmentos.map((seg, idx) => (
              <li key={`${seg.nombre}-${idx}`} className="flex items-center gap-1.5">
                <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-sm ${nivelDe(seg.nombre).color}`} />
                {seg.nombre}
                <span className="font-medium tabular-nums text-stone-900">{seg.porcentaje} %</span>
              </li>
            ))}
          </ul>
        </section>
      </>
    );
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Segmentos de clientes"
        subtitulo="Tus clientes con compras, agrupados por su forma de comprar: qué tan reciente, qué tan seguido y cuánto gastan."
      />
      {contenido}
    </div>
  );
};

export default MineriaDatos;
