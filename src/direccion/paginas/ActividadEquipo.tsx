import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, History, RefreshCw } from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import FranjaKpi, { type CifraKpi } from '../../components/admin/FranjaKpi';
import Boton from '../../components/admin/Boton';
import Insignia from '../../components/admin/Insignia';
import EstadoVacio from '../../components/admin/EstadoVacio';
import Aviso from '../../components/admin/Aviso';
import { clasesTabla } from '../../components/admin/clasesTabla';
import { detallesLegibles, etiquetaEntidad, etiquetaRol, nombreActor } from '../../utils/etiquetasAuditoria';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface MiembroEquipo {
  id: number;
  nombre: string;
  apellido: string | null;
  rol: string;
  activo: boolean;
  ultimo_acceso: string | null;
  acciones: number;
  ultima_accion: string | null;
  entregadas: number;
  entregas_activas: number;
}

interface Movimiento {
  accion: string;
  entidad: string | null;
  entidad_id: number | null;
  detalles: string | null;
  created_at: string;
  nombre: string | null;
  apellido: string | null;
  rol: string | null;
}

interface ZonaEntrega {
  zona: string | null;
  colonia: string | null;
  pedidos: number;
}

interface KpisActividad {
  avisos_demora: number;
  clientes_atendidos_30d: number;
  pedidos_cerrados_30d: number;
  productos_movidos_30d: number;
  promos_creadas_30d: number;
}

/** Respuesta tal como llega (detalles se normaliza a texto al recibirla) */
interface RespuestaActividad {
  success: boolean;
  message?: string;
  equipo?: MiembroEquipo[];
  movimientos?: (Omit<Movimiento, 'detalles' | 'entidad_id'> & { detalles: unknown; entidad_id?: number | null })[];
  zonas?: ZonaEntrega[];
  kpis?: KpisActividad;
}

// La misma página se monta en dirección (/direccion/actividad) y en gerencia
// (/gerencia/actividad): los enlaces internos se arman con el área actual
// para no sacar a nadie de su menú. El acento lo pone cada panel.
type AreaActividad = '/direccion' | '/gerencia';

const areaDeRuta = (pathname: string): AreaActividad => (pathname.startsWith('/gerencia/') ? '/gerencia' : '/direccion');

/** Página del registro afectado, si existe en ambas áreas (el detalle de una comanda) */
const enlaceDeMovimiento = (mov: Movimiento, area: AreaActividad): string | null =>
  mov.entidad === 'comanda' && mov.entidad_id !== null ? `${area}/comandas/${mov.entidad_id}` : null;

const haceCuanto = (fecha: string | null) => {
  if (!fecha) return 'Nunca';
  const min = Math.floor((Date.now() - new Date(fecha).getTime()) / 60000);
  if (min < 1) return 'Ahora mismo';
  if (min < 60) return `Hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `Hace ${h} h`;
  const d = Math.floor(h / 24);
  return `Hace ${d} día${d > 1 ? 's' : ''}`;
};

const numero = (n: number) => n.toLocaleString('es-MX');

/** Mensaje para la persona: el del servidor o uno de conexión (fetch falla con TypeError en inglés) */
const textoError = (e: unknown): string =>
  e instanceof Error && !(e instanceof TypeError) && e.message
    ? e.message
    : 'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.';

/** Cifra principal de cada persona: entregas para repartidores, movimientos registrados para el resto */
const actividadDe = (m: MiembroEquipo): { valor: number; detalle: string } =>
  m.rol === 'repartidor'
    ? {
        valor: m.entregadas,
        detalle: `entrega${m.entregadas !== 1 ? 's' : ''}${m.entregas_activas > 0 ? ` · ${m.entregas_activas} en curso` : ''}`,
      }
    : { valor: m.acciones, detalle: `movimiento${m.acciones !== 1 ? 's' : ''}` };

const ActividadEquipo = () => {
  const { pathname } = useLocation();
  const area = areaDeRuta(pathname);
  const [equipo, setEquipo] = useState<MiembroEquipo[]>([]);
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [zonas, setZonas] = useState<ZonaEntrega[]>([]);
  const [kpis, setKpis] = useState<KpisActividad | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hayDatos = useRef(false);

  const cargar = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCargando(true);
      setError(null);
    }
    try {
      const res = await fetch(`${API_URL}/api/reportes/actividad-equipo`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` },
      });
      let data: RespuestaActividad | null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      if (!res.ok || !data?.success) throw new Error(data?.message || 'No se pudo cargar la actividad del equipo. Intenta de nuevo.');
      setEquipo(data.equipo ?? []);
      setMovimientos((data.movimientos ?? []).map(m => ({ ...m, entidad_id: m.entidad_id ?? null, detalles: detallesLegibles(m.detalles) })));
      setZonas(data.zonas ?? []);
      setKpis(data.kpis ?? null);
      setError(null);
      hayDatos.current = true;
    } catch (e) {
      // Un refresco que falla conserva el último dato; sin datos, se avisa
      if (!hayDatos.current) setError(textoError(e));
    }
    finally { setCargando(false); }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  // Datos al momento: la actividad se refresca sola
  useAutoRefresh(() => cargar(true), 30000);

  const encabezado = (
    <EncabezadoPagina
      titulo="Actividad del equipo"
      subtitulo="Qué está haciendo tu equipo y cómo se mueve la operación. Se actualiza sola."
    />
  );

  if (error) {
    return (
      <div className="space-y-6">
        {encabezado}
        <Aviso
          tono="error"
          titulo="No pudimos cargar la actividad del equipo"
          accion={<Boton variante="secundario" icono={RefreshCw} onClick={() => cargar()}>Reintentar</Boton>}
        >
          {error}
        </Aviso>
      </div>
    );
  }

  if (cargando) {
    return (
      <div className="space-y-6">
        {encabezado}
        <FranjaKpi cifras={[]} cargando celdasCargando={5} etiqueta="Cifras de la operación" />
        <p role="status" className="tarjeta-admin px-6 py-12 text-center text-sm text-stone-500">Cargando la actividad del equipo…</p>
      </div>
    );
  }

  const cifras: CifraKpi[] = kpis
    ? [
        { etiqueta: 'Clientes atendidos', valor: numero(kpis.clientes_atendidos_30d), nota: 'Con pedido en los últimos 30 días' },
        { etiqueta: 'Pedidos cerrados', valor: numero(kpis.pedidos_cerrados_30d), nota: 'Completados o entregados, 30 días' },
        { etiqueta: 'Productos con cambios', valor: numero(kpis.productos_movidos_30d), nota: 'Últimos 30 días' },
        { etiqueta: 'Promociones creadas', valor: numero(kpis.promos_creadas_30d), nota: 'Últimos 30 días' },
        { etiqueta: 'Avisos de demora', valor: numero(kpis.avisos_demora), nota: 'Enviados a clientes, en total' },
      ]
    : [];

  const maxZona = zonas.length > 0 ? Math.max(...zonas.map(z => z.pedidos)) : 1;

  return (
    <div className="space-y-6">
      {encabezado}

      {cifras.length > 0 && <FranjaKpi cifras={cifras} etiqueta="Cifras de la operación" />}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        {/* Equipo */}
        <section aria-labelledby="actividad-equipo-titulo" className="tarjeta-admin">
          <div className="px-5 pb-3 pt-4">
            <h2 id="actividad-equipo-titulo" className="text-[15px] font-semibold text-stone-900">Tu equipo</h2>
            <p className="mt-0.5 text-sm text-stone-500">Último acceso y lo que ha registrado cada persona.</p>
          </div>
          {equipo.length === 0 ? (
            <EstadoVacio titulo="Aún no hay personal registrado" />
          ) : (
            <div className={`${clasesTabla.contenedorInterno} border-t border-stone-200`}>
              <table className={clasesTabla.tabla}>
                <thead className={clasesTabla.cabecera}>
                  <tr>
                    <th scope="col" className={clasesTabla.th}>Persona</th>
                    <th scope="col" className={clasesTabla.th}>Último acceso</th>
                    <th scope="col" className={clasesTabla.thNumero}>Actividad</th>
                  </tr>
                </thead>
                <tbody className={clasesTabla.cuerpo}>
                  {equipo.map(m => {
                    const actividad = actividadDe(m);
                    return (
                      <tr key={m.id} className={clasesTabla.fila}>
                        <td className={clasesTabla.td}>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="font-medium text-stone-900">{nombreActor(m.nombre, m.apellido)}</span>
                            {!m.activo && <Insignia>Inactiva</Insignia>}
                          </div>
                          <p className="text-stone-500">{etiquetaRol(m.rol)}</p>
                        </td>
                        <td className={`${clasesTabla.td} whitespace-nowrap`}>{haceCuanto(m.ultimo_acceso)}</td>
                        <td className={clasesTabla.tdNumero}>
                          <span className="font-medium text-stone-900">{numero(actividad.valor)}</span>
                          <span className="block text-xs text-stone-500">{actividad.detalle}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Zonas con más entregas */}
        <section aria-labelledby="actividad-zonas-titulo" className="tarjeta-admin p-5">
          <h2 id="actividad-zonas-titulo" className="text-[15px] font-semibold text-stone-900">Zonas con más entregas</h2>
          <p className="mt-0.5 text-sm text-stone-500">Colonias y comunidades a donde más se envía (pedidos a domicilio no cancelados).</p>
          {zonas.length === 0 ? (
            <EstadoVacio titulo="Aún no hay entregas a domicilio" />
          ) : (
            <ul className="mt-4 space-y-3">
              {zonas.map(z => (
                <li key={`${z.zona ?? ''}|${z.colonia ?? ''}`} className="grid grid-cols-[minmax(0,11rem)_2.5rem_minmax(0,1fr)] items-center gap-3 text-sm">
                  <span className="truncate text-stone-700" title={z.colonia || undefined}>{z.colonia || 'Sin colonia'}</span>
                  <span className="text-right font-medium tabular-nums text-stone-900">{numero(z.pedidos)}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-stone-100" aria-hidden="true">
                    <span className="block h-full rounded-full bg-oliva-600" style={{ width: `${Math.round((z.pedidos / maxZona) * 100)}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Últimos movimientos */}
      <section aria-labelledby="actividad-movimientos-titulo" className="tarjeta-admin p-5">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div>
            <h2 id="actividad-movimientos-titulo" className="text-[15px] font-semibold text-stone-900">Últimos movimientos del equipo</h2>
            <p className="mt-0.5 text-sm text-stone-500">Productos, promociones, estados de pedido, aprobaciones y avisos, con quién lo hizo.</p>
          </div>
          {/* La bitácora completa solo existe en dirección */}
          {area === '/direccion' && (
            <Link
              to="/direccion/bitacora"
              className="inline-flex items-center gap-1 rounded text-sm font-medium text-acento hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-acento/40"
            >
              Ver la bitácora completa <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
        </div>
        {movimientos.length === 0 ? (
          <EstadoVacio
            icono={History}
            titulo="Aún no hay movimientos registrados"
            descripcion="Aparecen solos cuando alguien crea un producto, cambia el estado de un pedido o avisa una demora."
          />
        ) : (
          <ul className="mt-3 divide-y divide-stone-100">
            {movimientos.map((mov, i) => {
              const enlace = enlaceDeMovimiento(mov, area);
              return (
                <li key={`${mov.created_at}-${i}`} className="flex items-start justify-between gap-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm text-stone-700">
                      <span className="font-medium text-stone-900">{nombreActor(mov.nombre, mov.apellido)}</span>
                      {' · '}{mov.accion}
                    </p>
                    <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      <Insignia>{etiquetaEntidad(mov.entidad)}</Insignia>
                      {/* Detalles: hasta dos líneas en el teléfono (ahí no hay title al pasar el cursor), una en pantallas anchas */}
                      {enlace ? (
                        <Link
                          to={enlace}
                          aria-label={mov.detalles ? `Abrir comanda: ${mov.detalles}` : undefined}
                          className="line-clamp-2 min-w-0 max-w-full break-words rounded text-sm text-stone-700 underline decoration-stone-300 underline-offset-2 hover:decoration-stone-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-acento/40 sm:line-clamp-1"
                        >
                          {mov.detalles ?? 'Ver comanda'}
                        </Link>
                      ) : mov.detalles && (
                        <span className="line-clamp-2 min-w-0 max-w-full break-words text-sm text-stone-500 sm:line-clamp-1" title={mov.detalles}>{mov.detalles}</span>
                      )}
                    </div>
                  </div>
                  <span className="mt-0.5 flex-shrink-0 whitespace-nowrap text-xs text-stone-500">{haceCuanto(mov.created_at)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};

export default ActividadEquipo;
