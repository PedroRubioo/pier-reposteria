import { useState, useEffect, useMemo, useCallback, useId } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Clock, MessageCircle, Phone, RefreshCw, Search, Send } from 'lucide-react';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import EstadoVacio from '../../components/admin/EstadoVacio';
import FranjaKpi from '../../components/admin/FranjaKpi';
import Insignia, { type TonoInsignia } from '../../components/admin/Insignia';
import { API_URL, encabezados, entero, textoError } from '../../direccion/componentes/ventas/utilidadesVentas';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { decodificarSanitizado } from '../../utils/etiquetasAuditoria';
import { enlacesContacto, recargarResumenTurno, useAreaPersonal } from '../turno/turno';

type EstadoQueja = 'pendiente' | 'en_proceso' | 'resuelto';

interface Queja {
  id: number; ticket: string; tipo: 'queja' | 'sugerencia' | 'comentario';
  categoria: 'producto' | 'servicio' | 'plataforma' | 'otro';
  cliente_nombre: string; cliente_apellido: string | null; cliente_email: string | null;
  cliente_telefono: string | null;
  asunto: string; descripcion: string;
  pedido_id: number | null;
  /** Número del pedido relacionado; null si la queja no tiene pedido */
  pedido_numero: string | null;
  prioridad: 'alta' | 'media' | 'baja';
  estado: EstadoQueja;
  respuesta: string | null; created_at: string; updated_at: string;
}

/** Lo que cambia al responder (el PUT responde la fila completa del ticket) */
type CambioQueja = Pick<Queja, 'estado' | 'respuesta' | 'updated_at'>;

interface RespuestaLista {
  success?: boolean;
  message?: string;
  quejas?: Queja[];
}

interface RespuestaCambio {
  success?: boolean;
  message?: string;
  queja?: CambioQueja;
}

/** JSON de la respuesta; null si el cuerpo no se puede leer */
async function leerJson<T>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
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
const ESTADOS_QUEJA: Record<EstadoQueja, Etiquetado> = {
  pendiente: { etiqueta: 'Pendiente', tono: 'aviso' },
  en_proceso: { etiqueta: 'En proceso', tono: 'neutro' },
  resuelto: { etiqueta: 'Resuelto', tono: 'positivo' },
};

// Respuestas que se pueden cumplir: ninguna promete compensación ni descuento
const RESPUESTAS_RAPIDAS: Record<string, string[]> = {
  queja: [
    'Sentimos la molestia. Te llamaremos para resolverlo contigo.',
    'Lamentamos lo ocurrido. Pasa a la sucursal con tu número de pedido y lo resolvemos ahí mismo.',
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

const MINIMO_RESPUESTA = 10;

const CAMPO =
  'h-9 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 ' +
  'focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/15';
const CAMPO_TEXTO =
  'block w-full resize-none rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 ' +
  'focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/15';

const nombreCliente = (q: Queja): string =>
  decodificarSanitizado([q.cliente_nombre, q.cliente_apellido].filter(Boolean).join(' ')) || 'Cliente';

/** Teléfono del cliente para llamar o escribirle por WhatsApp; nada si no tiene uno completo */
const ContactoCliente = ({ telefono }: { telefono: string | null }) => {
  const enlaces = enlacesContacto(telefono);
  if (!enlaces || !telefono) return null;
  return (
    <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      <a href={enlaces.tel} aria-label={`Llamar al ${telefono}`} className="inline-flex items-center gap-1 text-acento hover:underline">
        <Phone size={12} aria-hidden="true" />{telefono}
      </a>
      <a href={enlaces.whatsapp} target="_blank" rel="noopener noreferrer" aria-label={`Escribir por WhatsApp al ${telefono}`}
        className="inline-flex items-center gap-1 text-acento hover:underline">
        <MessageCircle size={12} aria-hidden="true" />WhatsApp
      </a>
    </span>
  );
};

interface Toast {
  id: number;
  mensaje: string;
  tono: 'exito' | 'error';
}

interface GestionQuejasProps {
  /** Dentro de otra página que ya pone el título (Atención a clientes) */
  incrustada?: boolean;
}

// Quejas, sugerencias y comentarios: la pestaña Quejas de Atención a clientes
// en los tres paneles. Cada acción espera al servidor y solo cambia la
// pantalla si sale bien.
const GestionQuejas = ({ incrustada = false }: GestionQuejasProps) => {
  const [quejas, setQuejas] = useState<Queja[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  // Los enlaces al pedido se quedan en el panel que muestra la página
  const area = useAreaPersonal();

  const cargarQuejas = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/quejas`, { headers: encabezados() });
      const data = await leerJson<RespuestaLista>(res);
      if (!res.ok || !data?.success || !Array.isArray(data.quejas)) {
        throw new Error(data?.message || 'No se pudieron cargar las quejas y sugerencias.');
      }
      setQuejas(data.quejas);
      setErrorCarga(null);
    } catch (e) {
      setErrorCarga(textoError(e));
    } finally {
      setCargando(false);
    }
  }, []);
  useEffect(() => { void cargarQuejas(); }, [cargarQuejas]);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(cargarQuejas, 30000);

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [quejaExpandida, setQuejaExpandida] = useState<number | null>(null);
  const [respuestaTexto, setRespuestaTexto] = useState('');
  // Ticket y estado que se están guardando (el botón pulsado muestra la espera)
  const [enviando, setEnviando] = useState<{ id: number; estado: EstadoQueja; conRespuesta: boolean } | null>(null);
  const [errorAccion, setErrorAccion] = useState<{ id: number; mensaje: string } | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const idBase = useId();

  const mostrarToast = useCallback((mensaje: string, tono: Toast['tono']) => {
    setToast({ id: Date.now(), mensaje, tono });
  }, []);

  const quejasFiltradas = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return quejas.filter(q => {
      const matchBusqueda = q.ticket.toLowerCase().includes(texto) ||
                            nombreCliente(q).toLowerCase().includes(texto) ||
                            decodificarSanitizado(q.asunto).toLowerCase().includes(texto);
      const matchEstado = filtroEstado === 'todos' || q.estado === filtroEstado;
      const matchTipo = filtroTipo === 'todos' || q.tipo === filtroTipo;
      return matchBusqueda && matchEstado && matchTipo;
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [quejas, busqueda, filtroEstado, filtroTipo]);

  /** PUT del ticket; true si el servidor lo guardó. Si falla, el mensaje queda en el ticket */
  const guardarQueja = async (queja: Queja, estado: EstadoQueja, respuesta?: string): Promise<boolean> => {
    setEnviando({ id: queja.id, estado, conRespuesta: respuesta !== undefined });
    setErrorAccion(null);
    try {
      const res = await fetch(`${API_URL}/api/quejas/${queja.id}`, {
        method: 'PUT',
        headers: encabezados(),
        body: JSON.stringify(respuesta !== undefined ? { estado, respuesta } : { estado }),
      });
      const data = await leerJson<RespuestaCambio>(res);
      if (!res.ok || !data?.success || !data.queja) {
        throw new Error(data?.message || 'No se pudo guardar el ticket. Intenta de nuevo.');
      }
      const cambio = data.queja;
      setQuejas(prev => prev.map(q => (
        q.id === queja.id ? { ...q, estado: cambio.estado, respuesta: cambio.respuesta, updated_at: cambio.updated_at } : q
      )));
      recargarResumenTurno();
      return true;
    } catch (e) {
      setErrorAccion({ id: queja.id, mensaje: textoError(e) });
      return false;
    } finally {
      setEnviando(null);
    }
  };

  /** «Responder y resolver» cierra el ticket; «Responder sin cerrar» lo deja en proceso */
  const responder = async (queja: Queja, estado: 'resuelto' | 'en_proceso') => {
    const texto = respuestaTexto.trim();
    if (texto.length < MINIMO_RESPUESTA) {
      setErrorAccion({ id: queja.id, mensaje: `La respuesta debe tener al menos ${MINIMO_RESPUESTA} caracteres.` });
      return;
    }
    if (await guardarQueja(queja, estado, texto)) {
      setRespuestaTexto('');
      mostrarToast(
        estado === 'resuelto'
          ? `Respuesta enviada: ${queja.ticket} quedó resuelto`
          : `Respuesta enviada: ${queja.ticket} sigue en proceso`,
        'exito',
      );
    }
  };

  const marcarEnProceso = async (queja: Queja) => {
    if (await guardarQueja(queja, 'en_proceso')) mostrarToast(`${queja.ticket} quedó en proceso`, 'exito');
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

  const formatearFecha = (f: string) => new Date(f).toLocaleDateString('es-MX', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'America/Mexico_City',
  });

  const reintentar = () => {
    setCargando(true);
    void cargarQuejas();
  };

  const hayFiltros = busqueda.trim() !== '' || filtroEstado !== 'todos' || filtroTipo !== 'todos';
  const sinDatos = !cargando && errorCarga !== null && quejas.length === 0;

  return (
    <div className="space-y-6">
      {!incrustada && (
        <EncabezadoPagina
          titulo="Quejas y sugerencias"
          subtitulo="Lo que los clientes reportan o proponen: responde y da seguimiento a cada ticket."
        />
      )}

      {sinDatos ? (
        <Aviso
          tono="error"
          titulo="No pudimos cargar los tickets"
          accion={<Boton variante="secundario" icono={RefreshCw} onClick={reintentar}>Reintentar</Boton>}
        >
          {errorCarga}
        </Aviso>
      ) : (
        <>
          <FranjaKpi
            etiqueta="Resumen de quejas y sugerencias"
            cargando={cargando}
            celdasCargando={4}
            cifras={[
              { etiqueta: 'Pendientes', valor: entero(stats.pendientes) },
              { etiqueta: 'En proceso', valor: entero(stats.enProceso) },
              { etiqueta: 'Resueltos', valor: entero(stats.resueltos) },
              { etiqueta: 'Quejas recibidas', valor: entero(stats.quejasTotales) },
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
                const ocupado = enviando?.id === queja.id;
                const error = errorAccion?.id === queja.id ? errorAccion.mensaje : null;
                return (
                  <li key={queja.id} className="tarjeta-admin overflow-hidden">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={idDetalle}
                      onClick={() => { setQuejaExpandida(isExpanded ? null : queja.id); setRespuestaTexto(''); setErrorAccion(null); }}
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
                        <span className="mt-1.5 block truncate text-sm font-semibold text-stone-900">{decodificarSanitizado(queja.asunto)}</span>
                        <span className="mt-0.5 block text-xs text-stone-500">
                          {queja.ticket} · {nombreCliente(queja)} · {formatearFecha(queja.created_at)}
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
                            <dd className="mt-0.5 font-medium text-stone-900">{nombreCliente(queja)}</dd>
                            {queja.cliente_email && <dd className="break-all text-xs text-stone-500">{queja.cliente_email}</dd>}
                            <dd><ContactoCliente telefono={queja.cliente_telefono} /></dd>
                          </div>
                          <div>
                            <dt className="text-xs text-stone-500">Categoría</dt>
                            <dd className="mt-0.5 text-stone-900">{CATEGORIAS[queja.categoria] ?? queja.categoria}</dd>
                          </div>
                          <div className="min-w-0">
                            <dt className="text-xs text-stone-500">Pedido</dt>
                            <dd className="mt-0.5">
                              {queja.pedido_numero ? (
                                <Link
                                  to={`${area}/pedidos?buscar=${encodeURIComponent(queja.pedido_numero)}`}
                                  className="break-all font-medium text-acento hover:underline"
                                >
                                  {queja.pedido_numero}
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
                          <p className="mt-1 whitespace-pre-line rounded-lg bg-stone-50 p-3 text-sm text-stone-700">{decodificarSanitizado(queja.descripcion)}</p>
                        </div>

                        {queja.respuesta && (
                          <div className="border-l-2 border-oliva-600 pl-3">
                            <p className="text-xs font-medium text-oliva-700">Respuesta de Pier Repostería</p>
                            <p className="mt-0.5 whitespace-pre-line text-sm text-stone-700">{decodificarSanitizado(queja.respuesta)}</p>
                          </div>
                        )}

                        {queja.estado !== 'resuelto' && (
                          <div className="space-y-3 border-t border-stone-100 pt-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <label htmlFor={`${idDetalle}-respuesta`} className="text-sm font-medium text-stone-700">Responder al cliente</label>
                              {queja.estado === 'pendiente' && (
                                <Boton
                                  variante="secundario"
                                  disabled={ocupado}
                                  cargando={ocupado && enviando?.conRespuesta === false}
                                  onClick={() => void marcarEnProceso(queja)}
                                >
                                  Marcar en proceso
                                </Boton>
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
                                  {nota.length > 50 ? `${nota.slice(0, 50)}…` : nota}
                                </button>
                              ))}
                            </div>
                            <textarea id={`${idDetalle}-respuesta`} value={respuestaTexto} onChange={(e) => setRespuestaTexto(e.target.value)}
                              rows={3} placeholder="Escribe tu respuesta o elige una respuesta rápida"
                              className={CAMPO_TEXTO} />
                            {error && <Aviso tono="error">{error}</Aviso>}
                            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                              <Boton
                                variante="secundario"
                                disabled={ocupado}
                                cargando={ocupado && enviando?.estado === 'en_proceso' && enviando.conRespuesta}
                                onClick={() => void responder(queja, 'en_proceso')}
                              >
                                Responder sin cerrar
                              </Boton>
                              <Boton
                                icono={Send}
                                disabled={ocupado}
                                cargando={ocupado && enviando?.estado === 'resuelto'}
                                onClick={() => void responder(queja, 'resuelto')}
                              >
                                Responder y resolver
                              </Boton>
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
        </>
      )}

      {toast && (
        <Aviso key={toast.id} flotante tono={toast.tono} autoCerrarMs={3500} alCerrar={() => setToast(null)}>
          {toast.mensaje}
        </Aviso>
      )}
    </div>
  );
};

export default GestionQuejas;
