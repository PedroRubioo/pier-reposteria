import { Camera, Search, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import Dialogo from '../../components/admin/Dialogo';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import EstadoVacio from '../../components/admin/EstadoVacio';
import FranjaKpi from '../../components/admin/FranjaKpi';
import Insignia, { type TonoInsignia } from '../../components/admin/Insignia';
import { clasesTabla } from '../../components/admin/clasesTabla';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface Reembolso {
  id: number; pedido_numero: string; cliente_nombre: string; cliente_email: string;
  monto: number; motivo: 'producto_danado' | 'no_satisfecho' | 'pedido_incorrecto' | 'tardanza';
  descripcion: string; fotos_evidencia: string[];
  estado: 'pendiente' | 'en_revision' | 'aprobado' | 'rechazado' | 'procesado';
  justificacion_rechazo: string; created_at: string; updated_at: string;
  dias_desde_compra: number; cumple_politica: boolean;
}

const MOTIVOS: Record<string, string> = {
  producto_danado: 'Producto dañado', no_satisfecho: 'No satisfecho',
  pedido_incorrecto: 'Pedido incorrecto', tardanza: 'Tardanza en preparación',
};

/** Nombre del motivo; uno que no está en la lista (p. ej. 'otro') se muestra con mayúscula inicial */
const motivoLegible = (motivo: string): string => {
  if (MOTIVOS[motivo]) return MOTIVOS[motivo];
  const texto = (motivo ?? '').replace(/_/g, ' ');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

// Color solo para el estado (contrato §1): lo que espera respuesta en ámbar,
// lo resuelto a favor en oliva y lo rechazado en rojo
const ESTADOS: Record<Reembolso['estado'], { etiqueta: string; tono: TonoInsignia }> = {
  pendiente: { etiqueta: 'Pendiente', tono: 'aviso' },
  en_revision: { etiqueta: 'En revisión', tono: 'neutro' },
  aprobado: { etiqueta: 'Aprobado', tono: 'positivo' },
  rechazado: { etiqueta: 'Rechazado', tono: 'peligro' },
  procesado: { etiqueta: 'Procesado', tono: 'positivo' },
};

const estadoDe = (estado: string): { etiqueta: string; tono: TonoInsignia } =>
  ESTADOS[estado as Reembolso['estado']] ?? { etiqueta: estado, tono: 'neutro' };

// El monto puede llegar como texto (NUMERIC de PostgreSQL)
const pesos = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
const formatearMonto = (monto: number | string) => pesos.format(Number(monto) || 0);

const CAMPO =
  'h-9 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 ' +
  'focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/15';
const CAMPO_TEXTO =
  'block w-full resize-none rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 ' +
  'focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/15';

const getToken = () => localStorage.getItem('pierreposteria_token');
const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

interface GestionReembolsosProps {
  /** Dentro de otra página que ya pone el título (Atención a clientes de dirección) */
  incrustada?: boolean;
}

// Reembolsos: la misma página en /empleado, /gerencia y en la pestaña
// Reembolsos de Atención a clientes (dirección)
const GestionReembolsos = ({ incrustada = false }: GestionReembolsosProps) => {
  const [reembolsos, setReembolsos] = useState<Reembolso[]>([]);
  const [cargando, setCargando] = useState(true);
  // Los enlaces al pedido se quedan en el panel que muestra la página
  const panel = useLocation().pathname.split('/')[1] || 'empleado';
  const rutaPedidos = `/${panel}/pedidos`;

  const cargarReembolsos = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/reembolsos`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success) setReembolsos(data.reembolsos);
    } catch { console.error('Error cargando reembolsos'); }
    finally { setCargando(false); }
  }, []);
  useEffect(() => { cargarReembolsos(); }, [cargarReembolsos]);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(cargarReembolsos, 30000);

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [modalDetalle, setModalDetalle] = useState<Reembolso | null>(null);
  const [modalAccion, setModalAccion] = useState<{ reembolso: Reembolso; accion: 'aprobar' | 'rechazar' } | null>(null);
  const [justificacion, setJustificacion] = useState('');
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);
  const [fotoAmpliada, setFotoAmpliada] = useState<string | null>(null);
  const idBusqueda = useId();
  const idEstado = useId();
  const idJustificacion = useId();

  const mostrarToast = useCallback((mensaje: string, tipo: 'exito' | 'error') => {
    setToast({ mensaje, tipo });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const reembolsosFiltrados = useMemo(() => {
    return reembolsos.filter(r => {
      const matchBusqueda = r.pedido_numero.toLowerCase().includes(busqueda.toLowerCase()) ||
                            r.cliente_nombre.toLowerCase().includes(busqueda.toLowerCase());
      const matchEstado = filtroEstado === 'todos' || r.estado === filtroEstado;
      return matchBusqueda && matchEstado;
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [reembolsos, busqueda, filtroEstado]);

  const procesarAccion = () => {
    if (!modalAccion) return;
    const { reembolso, accion } = modalAccion;
    if (accion === 'rechazar' && justificacion.length < 20) {
      mostrarToast('La justificación debe tener al menos 20 caracteres', 'error');
      return;
    }
    fetch(`${API_URL}/api/reembolsos/${reembolso.id}`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ estado: accion === 'aprobar' ? 'aprobado' : 'rechazado', respuesta_admin: accion === 'aprobar' ? justificacion || 'Reembolso aprobado' : undefined, justificacion_rechazo: accion === 'rechazar' ? justificacion : undefined }) }).catch(() => {});
    setReembolsos(prev => prev.map(r => r.id === reembolso.id ? {
      ...r, estado: accion === 'aprobar' ? 'aprobado' : 'rechazado',
      justificacion_rechazo: accion === 'rechazar' ? justificacion : '',
      updated_at: new Date().toISOString(),
    } : r));
    mostrarToast(`Reembolso ${reembolso.pedido_numero} ${accion === 'aprobar' ? 'aprobado' : 'rechazado'}`, 'exito');
    setModalAccion(null);
    setModalDetalle(null);
    setJustificacion('');
  };

  const stats = useMemo(() => ({
    pendientes: reembolsos.filter(r => r.estado === 'pendiente').length,
    aprobados: reembolsos.filter(r => r.estado === 'aprobado').length,
    rechazados: reembolsos.filter(r => r.estado === 'rechazado').length,
    totalReembolsado: reembolsos.filter(r => r.estado === 'aprobado').reduce((s, r) => s + Number(r.monto), 0),
  }), [reembolsos]);

  const formatearFecha = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });

  const hayFiltros = busqueda.trim() !== '' || filtroEstado !== 'todos';
  const fotosDetalle = modalDetalle?.fotos_evidencia || [];

  return (
    <div className="space-y-6">
      {!incrustada && (
        <EncabezadoPagina
          titulo="Reembolsos"
          subtitulo="Solicitudes de reembolso de los clientes: revisa la evidencia y aprueba o rechaza cada una."
        />
      )}

      <FranjaKpi
        etiqueta="Resumen de reembolsos"
        cargando={cargando}
        celdasCargando={4}
        cifras={[
          { etiqueta: 'Pendientes', valor: stats.pendientes.toLocaleString('es-MX') },
          { etiqueta: 'Aprobados', valor: stats.aprobados.toLocaleString('es-MX') },
          { etiqueta: 'Rechazados', valor: stats.rechazados.toLocaleString('es-MX') },
          { etiqueta: 'Monto aprobado', valor: formatearMonto(stats.totalReembolsado) },
        ]}
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor={idBusqueda} className="sr-only">Buscar por pedido o cliente</label>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" aria-hidden="true" />
          <input id={idBusqueda} type="search" placeholder="Buscar por pedido o cliente" value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
            className={`${CAMPO} pl-9`} />
        </div>
        <label htmlFor={idEstado} className="sr-only">Estado de la solicitud</label>
        <select id={idEstado} value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} className={`${CAMPO} cursor-pointer sm:w-52`}>
          <option value="todos">Todos los estados</option>
          <option value="pendiente">Pendientes</option>
          <option value="en_revision">En revisión</option>
          <option value="aprobado">Aprobados</option>
          <option value="rechazado">Rechazados</option>
          <option value="procesado">Procesados</option>
        </select>
      </div>

      <div className={clasesTabla.contenedor}>
        {cargando ? (
          <p role="status" className="px-4 py-12 text-center text-sm text-stone-500">Cargando solicitudes…</p>
        ) : reembolsosFiltrados.length === 0 ? (
          <EstadoVacio
            titulo={hayFiltros ? 'Ninguna solicitud coincide' : 'No hay solicitudes de reembolso'}
            descripcion={hayFiltros ? 'Prueba con otra búsqueda o con otro estado.' : 'Cuando un cliente pida un reembolso, aparecerá aquí.'}
          />
        ) : (
          <table className={clasesTabla.tabla}>
            <thead className={clasesTabla.cabecera}>
              <tr>
                <th scope="col" className={clasesTabla.th}>Pedido</th>
                <th scope="col" className={`${clasesTabla.th} hidden md:table-cell`}>Cliente</th>
                <th scope="col" className={`${clasesTabla.th} hidden lg:table-cell`}>Motivo</th>
                <th scope="col" className={clasesTabla.thNumero}>Monto</th>
                <th scope="col" className={`${clasesTabla.th} hidden md:table-cell`}>Política</th>
                <th scope="col" className={clasesTabla.th}>Estado</th>
                <th scope="col" className={clasesTabla.th}><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody className={clasesTabla.cuerpo}>
              {reembolsosFiltrados.map(r => {
                const estado = estadoDe(r.estado);
                return (
                  <tr key={r.id} className={clasesTabla.fila}>
                    <td className={clasesTabla.tdPrincipal}>
                      <Link to={rutaPedidos} className="whitespace-nowrap hover:text-acento hover:underline">{r.pedido_numero}</Link>
                      <span className="block text-xs font-normal text-stone-500">{formatearFecha(r.created_at)}</span>
                    </td>
                    <td className={`${clasesTabla.td} hidden md:table-cell`}>{r.cliente_nombre}</td>
                    <td className={`${clasesTabla.td} hidden lg:table-cell`}>{motivoLegible(r.motivo)}</td>
                    <td className={`${clasesTabla.tdNumero} font-medium text-stone-900`}>{formatearMonto(r.monto)}</td>
                    <td className={`${clasesTabla.td} hidden md:table-cell`}>
                      {r.cumple_politica
                        ? <Insignia tono="positivo">Cumple</Insignia>
                        : <Insignia tono="peligro">No cumple</Insignia>}
                    </td>
                    <td className={clasesTabla.td}><Insignia tono={estado.tono}>{estado.etiqueta}</Insignia></td>
                    <td className={`${clasesTabla.td} text-right`}>
                      <button type="button" onClick={() => setModalDetalle(r)} className="whitespace-nowrap font-medium text-acento hover:underline">
                        Ver detalle
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Los diálogos que se abren encima van antes que el detalle: al aprobar
          o rechazar se cierran los dos a la vez y así cada uno devuelve la
          página como la encontró */}
      {modalAccion && (
        <Dialogo
          abierto
          alCerrar={() => setModalAccion(null)}
          titulo={modalAccion.accion === 'aprobar' ? 'Aprobar reembolso' : 'Rechazar reembolso'}
          descripcion={`Pedido ${modalAccion.reembolso.pedido_numero} · ${formatearMonto(modalAccion.reembolso.monto)}`}
          tamano="sm"
          pie={
            <>
              <Boton variante="secundario" onClick={() => setModalAccion(null)}>Cancelar</Boton>
              <Boton variante={modalAccion.accion === 'aprobar' ? 'principal' : 'peligro'} onClick={procesarAccion}>
                {modalAccion.accion === 'aprobar' ? 'Aprobar' : 'Rechazar'}
              </Boton>
            </>
          }
        >
          {modalAccion.accion === 'rechazar' ? (
            <div>
              <label htmlFor={idJustificacion} className="block text-sm font-medium text-stone-700">Justificación del rechazo</label>
              <textarea id={idJustificacion} value={justificacion} onChange={(e) => setJustificacion(e.target.value)}
                rows={3} placeholder="Explica el motivo del rechazo (mínimo 20 caracteres)"
                className={`${CAMPO_TEXTO} mt-1.5`} />
              <p className="mt-1 text-xs tabular-nums text-stone-500">{justificacion.length} de 20 caracteres como mínimo</p>
            </div>
          ) : (
            <p>
              Se reembolsarán <span className="font-semibold text-stone-900">{formatearMonto(modalAccion.reembolso.monto)}</span> al
              método de pago original mediante Stripe.
            </p>
          )}
        </Dialogo>
      )}

      {fotoAmpliada && (
        <Dialogo abierto alCerrar={() => setFotoAmpliada(null)} titulo="Evidencia fotográfica" tamano="xl">
          <img src={fotoAmpliada} alt="Evidencia ampliada" className="mx-auto max-h-[70vh] w-auto max-w-full rounded-lg object-contain" />
        </Dialogo>
      )}

      {modalDetalle && (
        <Dialogo
          abierto
          alCerrar={() => setModalDetalle(null)}
          titulo={`Solicitud del pedido ${modalDetalle.pedido_numero}`}
          descripcion={
            <>
              Recibida el {formatearFecha(modalDetalle.created_at)} ·{' '}
              <Link to={rutaPedidos} className="font-medium text-acento hover:underline">Ver pedidos</Link>
            </>
          }
          tamano="lg"
          pie={modalDetalle.estado === 'pendiente' ? (
            <>
              <Boton variante="secundario" icono={ThumbsDown} onClick={() => { setModalAccion({ reembolso: modalDetalle, accion: 'rechazar' }); setJustificacion(''); }}>
                Rechazar
              </Boton>
              <Boton icono={ThumbsUp} onClick={() => setModalAccion({ reembolso: modalDetalle, accion: 'aprobar' })}>
                Aprobar
              </Boton>
            </>
          ) : undefined}
        >
          <div className="space-y-5">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
              <div className="min-w-0">
                <dt className="text-xs text-stone-500">Cliente</dt>
                <dd className="mt-0.5 font-medium text-stone-900">{modalDetalle.cliente_nombre}</dd>
                {modalDetalle.cliente_email && <dd className="break-all text-xs text-stone-500">{modalDetalle.cliente_email}</dd>}
              </div>
              <div>
                <dt className="text-xs text-stone-500">Monto</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums text-stone-900">{formatearMonto(modalDetalle.monto)}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Motivo</dt>
                <dd className="mt-0.5 text-stone-900">{motivoLegible(modalDetalle.motivo)}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Estado</dt>
                <dd className="mt-1"><Insignia tono={estadoDe(modalDetalle.estado).tono}>{estadoDe(modalDetalle.estado).etiqueta}</Insignia></dd>
              </div>
            </dl>

            <div>
              <p className="text-xs text-stone-500">Descripción del cliente</p>
              <p className="mt-1 whitespace-pre-line rounded-lg bg-stone-50 p-3 text-stone-700">{modalDetalle.descripcion}</p>
            </div>

            <Aviso
              tono={modalDetalle.cumple_politica ? 'exito' : 'aviso'}
              titulo={modalDetalle.cumple_politica ? 'Cumple con la política de reembolso' : 'No cumple con la política de reembolso'}
            >
              Días desde la compra: {modalDetalle.dias_desde_compra}. Máximo permitido: el mismo día.
            </Aviso>

            {fotosDetalle.length > 0 && (
              <div>
                <p className="flex items-center gap-1.5 text-xs text-stone-500">
                  <Camera size={14} aria-hidden="true" /> Evidencia fotográfica ({fotosDetalle.length})
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {fotosDetalle.map((foto, i) => (
                    <button key={i} type="button" onClick={() => setFotoAmpliada(foto)} aria-label={`Ampliar la foto ${i + 1}`}
                      className="overflow-hidden rounded-lg border border-stone-200 transition-colors hover:border-stone-400">
                      <img src={foto} alt="" className="h-20 w-20 object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {modalDetalle.estado === 'rechazado' && modalDetalle.justificacion_rechazo && (
              <div className="border-l-2 border-red-300 pl-3">
                <p className="text-xs font-medium text-red-700">Justificación del rechazo</p>
                <p className="mt-0.5 text-stone-700">{modalDetalle.justificacion_rechazo}</p>
              </div>
            )}
          </div>
        </Dialogo>
      )}

      {toast && (
        <Aviso flotante tono={toast.tipo === 'exito' ? 'exito' : 'error'} alCerrar={() => setToast(null)}>
          {toast.mensaje}
        </Aviso>
      )}
    </div>
  );
};

export default GestionReembolsos;
