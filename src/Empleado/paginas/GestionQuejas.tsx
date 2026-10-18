import { useState, useEffect, useMemo, useCallback, useId } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Clock, Search, Send } from 'lucide-react';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import EstadoVacio from '../../components/admin/EstadoVacio';
import FranjaKpi from '../../components/admin/FranjaKpi';
import Insignia, { type TonoInsignia } from '../../components/admin/Insignia';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface Queja {
  id: number; ticket: string; tipo: 'queja' | 'sugerencia' | 'comentario';
  categoria: 'producto' | 'servicio' | 'plataforma' | 'otro';
  cliente_nombre: string; cliente_email: string; asunto: string; descripcion: string;
  pedido_numero?: string | null;
  /** GET /api/quejas manda el id del pedido relacionado (no su número) */
  pedido_id?: number | null;
  prioridad: 'alta' | 'media' | 'baja';
  estado: 'pendiente' | 'en_proceso' | 'resuelto';
  respuesta: string; created_at: string; updated_at: string;
}

interface Etiquetado {
  etiqueta: string;
  tono: TonoInsignia;
}

const TIPOS: Record<Queja['tipo'], string> = { queja: 'Queja', sugerencia: 'Sugerencia', comentario: 'Comentario' };
const CATEGORIAS: Record<Queja['categoria'], string> = { producto: 'Producto', servicio: 'Servicio', plataforma: 'Plataforma', otro: 'Otro' };
// Color solo para el estado (contrato §1): lo que espera respuesta en ámbar
const PRIORIDADES: Record<Queja['prioridad'], Etiquetado> = {
  alta: { etiqueta: 'Prioridad alta', tono: 'aviso' },
  media: { etiqueta: 'Prioridad media', tono: 'neutro' },
  baja: { etiqueta: 'Prioridad baja', tono: 'neutro' },
};
const ESTADOS_QUEJA: Record<Queja['estado'], Etiquetado> = {
  pendiente: { etiqueta: 'Pendiente', tono: 'aviso' },
  en_proceso: { etiqueta: 'En proceso', tono: 'neutro' },
  resuelto: { etiqueta: 'Resuelto', tono: 'positivo' },
};

const RESPUESTAS_RAPIDAS: Record<string, string[]> = {
  queja: [
    'Lamentamos mucho la experiencia que tuviste. Tomamos nota de tu comentario para mejorar nuestro servicio. Nos encantaría compensarte en tu próxima visita.',
    'Agradecemos que nos compartas tu experiencia. Ya tomamos medidas para que esto no vuelva a ocurrir. Te ofrecemos un descuento en tu próximo pedido como disculpa.',
    'Sentimos mucho lo sucedido. Tu satisfacción es muy importante para nosotros. Nos pondremos en contacto contigo directamente para resolverlo.',
  ],
  sugerencia: [
    '¡Excelente sugerencia! La compartiremos con nuestro equipo para evaluarla. Gracias por ayudarnos a mejorar.',
    'Nos encanta recibir ideas de nuestros clientes. Tomaremos en cuenta tu sugerencia para futuras mejoras en nuestro servicio.',
    'Gracias por tomarte el tiempo de escribirnos. Es una gran idea que vamos a considerar seriamente.',
  ],
  comentario: [
    '¡Muchas gracias por tus palabras! Nos motiva saber que disfrutas nuestros productos. Te esperamos pronto.',
    '¡Nos alegra mucho leer esto! Tu preferencia es lo que nos impulsa a seguir mejorando. ¡Gracias por ser parte de Pier Repostería!',
    'Gracias por compartir tu experiencia con nosotros. Nos llena de alegría saber que te gustó. ¡Te esperamos de vuelta!',
  ],
};

const CAMPO =
  'h-9 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 ' +
  'focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/15';
const CAMPO_TEXTO =
  'block w-full resize-none rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 ' +
  'focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/15';

const getToken = () => localStorage.getItem('pierreposteria_token');
const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

interface GestionQuejasProps {
  /** Dentro de otra página que ya pone el título (Atención a clientes de dirección) */
  incrustada?: boolean;
}

// Quejas, sugerencias y comentarios: la misma página en /empleado, /gerencia
// y en la pestaña Quejas de Atención a clientes (dirección)
const GestionQuejas = ({ incrustada = false }: GestionQuejasProps) => {
  const [quejas, setQuejas] = useState<Queja[]>([]);
  const [cargando, setCargando] = useState(true);
  // Los enlaces al pedido se quedan en el panel que muestra la página
  const panel = useLocation().pathname.split('/')[1] || 'empleado';
  const rutaPedidos = `/${panel}/pedidos`;

  const cargarQuejas = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/quejas`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success) setQuejas(data.quejas);
    } catch { console.error('Error cargando quejas'); }
    finally { setCargando(false); }
  }, []);
  useEffect(() => { cargarQuejas(); }, [cargarQuejas]);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(cargarQuejas, 30000);

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [quejaExpandida, setQuejaExpandida] = useState<number | null>(null);
  const [respuestaTexto, setRespuestaTexto] = useState('');
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);
  const idBase = useId();

  const mostrarToast = useCallback((mensaje: string, tipo: 'exito' | 'error') => {
    setToast({ mensaje, tipo });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const quejasFiltradas = useMemo(() => {
    return quejas.filter(q => {
      const matchBusqueda = q.ticket.toLowerCase().includes(busqueda.toLowerCase()) ||
                            q.cliente_nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
                            q.asunto.toLowerCase().includes(busqueda.toLowerCase());
      const matchEstado = filtroEstado === 'todos' || q.estado === filtroEstado;
      const matchTipo = filtroTipo === 'todos' || q.tipo === filtroTipo;
      return matchBusqueda && matchEstado && matchTipo;
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [quejas, busqueda, filtroEstado, filtroTipo]);

  const enviarRespuesta = (quejaId: number) => {
    if (respuestaTexto.trim().length < 10) {
      mostrarToast('La respuesta debe tener al menos 10 caracteres', 'error');
      return;
    }
    fetch(`${API_URL}/api/quejas/${quejaId}`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ estado: 'resuelto', respuesta: respuestaTexto.trim() }) }).catch(() => {});
    setQuejas(prev => prev.map(q => q.id === quejaId ? { ...q, respuesta: respuestaTexto.trim(), estado: 'resuelto' as const, updated_at: new Date().toISOString() } : q));
    mostrarToast('Respuesta enviada y ticket resuelto', 'exito');
    setRespuestaTexto('');
  };

  const marcarEnProceso = (quejaId: number) => {
    fetch(`${API_URL}/api/quejas/${quejaId}`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ estado: 'en_proceso' }) }).catch(() => {});
    setQuejas(prev => prev.map(q => q.id === quejaId ? { ...q, estado: 'en_proceso' as const, updated_at: new Date().toISOString() } : q));
    mostrarToast('Ticket marcado en proceso', 'exito');
  };

  const tiempoTranscurrido = (fecha: string): { texto: string; urgente: boolean } => {
    const diff = Date.now() - new Date(fecha).getTime();
    const horas = Math.floor(diff / (1000 * 60 * 60));
    const dias = Math.floor(horas / 24);
    if (dias > 2) return { texto: `${dias} días sin respuesta`, urgente: true };
    if (dias >= 1) return { texto: `${dias} día${dias > 1 ? 's' : ''} sin respuesta`, urgente: true };
    if (horas >= 1) return { texto: `${horas} h sin respuesta`, urgente: horas > 12 };
    return { texto: 'Reciente', urgente: false };
  };

  const stats = useMemo(() => ({
    pendientes: quejas.filter(q => q.estado === 'pendiente').length,
    enProceso: quejas.filter(q => q.estado === 'en_proceso').length,
    resueltos: quejas.filter(q => q.estado === 'resuelto').length,
    quejasTotales: quejas.filter(q => q.tipo === 'queja').length,
  }), [quejas]);

  const formatearFecha = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

  const hayFiltros = busqueda.trim() !== '' || filtroEstado !== 'todos' || filtroTipo !== 'todos';

  return (
    <div className="space-y-6">
      {!incrustada && (
        <EncabezadoPagina
          titulo="Quejas y sugerencias"
          subtitulo="Lo que los clientes reportan o proponen: responde y da seguimiento a cada ticket."
        />
      )}

      <FranjaKpi
        etiqueta="Resumen de quejas y sugerencias"
        cargando={cargando}
        celdasCargando={4}
        cifras={[
          { etiqueta: 'Pendientes', valor: stats.pendientes.toLocaleString('es-MX') },
          { etiqueta: 'En proceso', valor: stats.enProceso.toLocaleString('es-MX') },
          { etiqueta: 'Resueltos', valor: stats.resueltos.toLocaleString('es-MX') },
          { etiqueta: 'Quejas recibidas', valor: stats.quejasTotales.toLocaleString('es-MX') },
        ]}
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor={`${idBase}-busqueda`} className="sr-only">Buscar por ticket, cliente o asunto</label>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" aria-hidden="true" />
          <input id={`${idBase}-busqueda`} type="search" placeholder="Buscar por ticket, cliente o asunto" value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
            className={`${CAMPO} pl-9`} />
        </div>
        <label htmlFor={`${idBase}-tipo`} className="sr-only">Tipo</label>
        <select id={`${idBase}-tipo`} value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)} className={`${CAMPO} cursor-pointer sm:w-48`}>
          <option value="todos">Todos los tipos</option>
          <option value="queja">Quejas</option>
          <option value="sugerencia">Sugerencias</option>
          <option value="comentario">Comentarios</option>
        </select>
        <label htmlFor={`${idBase}-estado`} className="sr-only">Estado</label>
        <select id={`${idBase}-estado`} value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} className={`${CAMPO} cursor-pointer sm:w-48`}>
          <option value="todos">Todos los estados</option>
          <option value="pendiente">Pendientes</option>
          <option value="en_proceso">En proceso</option>
          <option value="resuelto">Resueltos</option>
        </select>
      </div>

      {cargando ? (
        <div className="tarjeta-admin">
          <p role="status" className="px-4 py-12 text-center text-sm text-stone-500">Cargando tickets…</p>
        </div>
      ) : quejasFiltradas.length === 0 ? (
        <div className="tarjeta-admin">
          <EstadoVacio
            titulo={hayFiltros ? 'Ningún ticket coincide' : 'No hay quejas ni sugerencias'}
            descripcion={hayFiltros ? 'Prueba con otra búsqueda o con otro filtro.' : 'Cuando un cliente envíe una queja, sugerencia o comentario, aparecerá aquí.'}
          />
        </div>
      ) : (
        <ul className="space-y-3">
          {quejasFiltradas.map(queja => {
            const isExpanded = quejaExpandida === queja.id;
            const tipo = TIPOS[queja.tipo] ?? queja.tipo;
            const estadoInfo: Etiquetado = ESTADOS_QUEJA[queja.estado] ?? { etiqueta: queja.estado, tono: 'neutro' };
            const prioridadInfo: Etiquetado = PRIORIDADES[queja.prioridad] ?? { etiqueta: queja.prioridad, tono: 'neutro' };
            const tiempo = queja.estado !== 'resuelto' ? tiempoTranscurrido(queja.created_at) : null;
            const idDetalle = `${idBase}-queja-${queja.id}`;
            return (
              <li key={queja.id} className="tarjeta-admin overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={idDetalle}
                  onClick={() => { setQuejaExpandida(isExpanded ? null : queja.id); setRespuestaTexto(''); }}
                  className="flex w-full items-start justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-stone-50 sm:px-5"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <Insignia>{tipo}</Insignia>
                      <Insignia tono={estadoInfo.tono}>{estadoInfo.etiqueta}</Insignia>
                      <Insignia tono={prioridadInfo.tono}>{prioridadInfo.etiqueta}</Insignia>
                      {tiempo && (
                        <span className={`inline-flex items-center gap-1 text-xs ${tiempo.urgente ? 'font-medium text-red-700' : 'text-stone-500'}`}>
                          <Clock size={12} aria-hidden="true" />{tiempo.texto}
                        </span>
                      )}
                    </span>
                    <span className="mt-1.5 block truncate text-sm font-semibold text-stone-900">{queja.asunto}</span>
                    <span className="mt-0.5 block text-xs text-stone-500">
                      {queja.ticket} · {queja.cliente_nombre} · {formatearFecha(queja.created_at)}
                    </span>
                  </span>
                  <ChevronDown size={18} aria-hidden="true"
                    className={`mt-0.5 flex-shrink-0 text-stone-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                </button>
                {isExpanded && (
                  <div id={idDetalle} className="space-y-4 border-t border-stone-200 px-4 py-4 sm:px-5">
                    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm md:grid-cols-4">
                      <div className="min-w-0">
                        <dt className="text-xs text-stone-500">Cliente</dt>
                        <dd className="mt-0.5 font-medium text-stone-900">{queja.cliente_nombre}</dd>
                        {queja.cliente_email && <dd className="break-all text-xs text-stone-500">{queja.cliente_email}</dd>}
                      </div>
                      <div>
                        <dt className="text-xs text-stone-500">Categoría</dt>
                        <dd className="mt-0.5 text-stone-900">{CATEGORIAS[queja.categoria] ?? queja.categoria}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-stone-500">Pedido</dt>
                        <dd className="mt-0.5">
                          {queja.pedido_numero || queja.pedido_id ? (
                            <Link to={rutaPedidos} className="font-medium text-acento hover:underline">
                              {queja.pedido_numero || 'Ver pedidos'}
                            </Link>
                          ) : <span className="text-stone-500">Sin pedido</span>}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-stone-500">Fecha</dt>
                        <dd className="mt-0.5 text-stone-900">{formatearFecha(queja.created_at)}</dd>
                      </div>
                    </dl>

                    <div>
                      <p className="text-xs text-stone-500">Mensaje del cliente</p>
                      <p className="mt-1 whitespace-pre-line rounded-lg bg-stone-50 p-3 text-sm text-stone-700">{queja.descripcion}</p>
                    </div>

                    {queja.respuesta && (
                      <div className="border-l-2 border-oliva-600 pl-3">
                        <p className="text-xs font-medium text-oliva-700">Respuesta de Pier Repostería</p>
                        <p className="mt-0.5 text-sm text-stone-700">{queja.respuesta}</p>
                      </div>
                    )}

                    {queja.estado !== 'resuelto' && (
                      <div className="space-y-3 border-t border-stone-100 pt-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label htmlFor={`${idDetalle}-respuesta`} className="text-sm font-medium text-stone-700">Responder al cliente</label>
                          {queja.estado === 'pendiente' && (
                            <Boton variante="secundario" onClick={() => marcarEnProceso(queja.id)}>Marcar en proceso</Boton>
                          )}
                        </div>
                        <div role="group" aria-label="Respuestas rápidas" className="flex flex-wrap gap-1.5">
                          {(RESPUESTAS_RAPIDAS[queja.tipo] || RESPUESTAS_RAPIDAS.comentario).map((nota, idx) => (
                            <button key={idx} type="button" title={nota} aria-pressed={respuestaTexto === nota} onClick={() => setRespuestaTexto(nota)}
                              className={`rounded-md border px-2.5 py-1 text-left text-xs transition-colors ${
                                respuestaTexto === nota
                                  ? 'border-acento/30 bg-acento/10 text-acento'
                                  : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50 hover:text-stone-900'
                              }`}>
                              {nota.slice(0, 50)}…
                            </button>
                          ))}
                        </div>
                        <textarea id={`${idDetalle}-respuesta`} value={respuestaTexto} onChange={(e) => setRespuestaTexto(e.target.value)}
                          rows={3} placeholder="Escribe tu respuesta o elige una respuesta rápida"
                          className={CAMPO_TEXTO} />
                        <div className="flex justify-end">
                          <Boton icono={Send} onClick={() => enviarRespuesta(queja.id)}>Enviar respuesta</Boton>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {toast && (
        <Aviso flotante tono={toast.tipo === 'exito' ? 'exito' : 'error'} alCerrar={() => setToast(null)}>
          {toast.mensaje}
        </Aviso>
      )}
    </div>
  );
};

export default GestionQuejas;
