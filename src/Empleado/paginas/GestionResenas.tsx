import { Check, ExternalLink, MessageCircle, RefreshCw, Search, Send, ShieldAlert, Star, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import { useState, useEffect, useCallback, useId, useMemo } from 'react';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import Dialogo from '../../components/admin/Dialogo';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import EstadoVacio from '../../components/admin/EstadoVacio';
import FranjaKpi from '../../components/admin/FranjaKpi';
import Insignia, { type TonoInsignia } from '../../components/admin/Insignia';
import { API_URL, encabezados, entero, textoError } from '../../direccion/componentes/ventas/utilidadesVentas';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { decodificarSanitizado } from '../../utils/etiquetasAuditoria';
import { recargarResumenTurno } from '../turno/turno';

interface Resena {
  id: number;
  producto_id: number;
  producto_nombre: string;
  producto_categoria?: string;
  cliente_nombre?: string;
  /** GET /api/resenas manda a quien la escribió como autor_nombre y autor_apellido */
  autor_nombre?: string | null;
  autor_apellido?: string | null;
  rating: number;
  titulo: string | null;
  comentario: string;
  respuesta_negocio: string | null;
  estado: 'pendiente' | 'aprobada' | 'rechazada';
  motivo_rechazo: string | null;
  auto_aprobada: boolean;
  verificada: boolean;
  util_count: number;
  created_at: string;
}

/** Lo que cambia al aprobar, rechazar o responder (el PUT responde la fila completa) */
type CambioResena = Pick<Resena, 'estado' | 'motivo_rechazo' | 'respuesta_negocio'>;

interface RespuestaLista {
  success?: boolean;
  message?: string;
  resenas?: Resena[];
}

interface RespuestaCambio {
  success?: boolean;
  message?: string;
  resena?: CambioResena;
}

/** JSON de la respuesta; null si el cuerpo no se puede leer */
async function leerJson<T>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

// Color solo para el estado (contrato §1)
const ESTADOS: Record<Resena['estado'], { etiqueta: string; tono: TonoInsignia }> = {
  pendiente: { etiqueta: 'En revisión', tono: 'aviso' },
  aprobada: { etiqueta: 'Aprobada', tono: 'positivo' },
  rechazada: { etiqueta: 'Rechazada', tono: 'peligro' },
};

const MINIMO_MOTIVO = 10;
const MINIMO_RESPUESTA = 5;

const CAMPO =
  'h-9 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 ' +
  'focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/15';
const CAMPO_TEXTO =
  'block w-full resize-none rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 ' +
  'focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/15';

interface GestionResenasProps {
  /** Dentro de otra página que ya pone el título (Atención a clientes) */
  incrustada?: boolean;
}

const AYUDA = 'Las reseñas de 4 y 5 estrellas sin groserías se publican solas; las demás esperan revisión.';

/** Nombre de quien escribió la reseña */
const nombreAutor = (r: Resena): string =>
  decodificarSanitizado(r.cliente_nombre || [r.autor_nombre, r.autor_apellido].filter(Boolean).join(' ')) || 'Cliente';

/** Por qué quedó retenida: la misma regla con la que el servidor publica sola una reseña (resenasRoutes.js) */
const motivoRetencion = (r: Resena): string =>
  r.rating < 4 ? 'Calificación baja (menos de 4 estrellas)' : 'Posible lenguaje inapropiado';

interface Toast {
  id: number;
  mensaje: string;
}

// Reseñas de productos: la pestaña Reseñas de Atención a clientes en los
// tres paneles. Cada acción espera al servidor y solo cambia la pantalla si
// sale bien.
const GestionResenas = ({ incrustada = false }: GestionResenasProps) => {
  const [resenas, setResenas] = useState<Resena[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const cargarResenas = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/resenas`, { headers: encabezados() });
      const data = await leerJson<RespuestaLista>(res);
      if (!res.ok || !data?.success || !Array.isArray(data.resenas)) {
        throw new Error(data?.message || 'No se pudieron cargar las reseñas.');
      }
      setResenas(data.resenas);
      setErrorCarga(null);
    } catch (e) {
      setErrorCarga(textoError(e));
    } finally {
      setCargando(false);
    }
  }, []);
  useEffect(() => { void cargarResenas(); }, [cargarResenas]);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(cargarResenas, 30000);

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [respuestaAbierta, setRespuestaAbierta] = useState<number | null>(null);
  const [respuestaTexto, setRespuestaTexto] = useState('');
  const [modalAccion, setModalAccion] = useState<{ resena: Resena; accion: 'aprobar' | 'rechazar' } | null>(null);
  const [motivoRechazo, setMotivoRechazo] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [errorRespuesta, setErrorRespuesta] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const idBase = useId();

  const mostrarToast = useCallback((mensaje: string) => {
    setToast({ id: Date.now(), mensaje });
  }, []);

  const resenasFiltradas = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return resenas.filter(r => {
      // Campos que pueden venir vacíos (título, nombre) no rompen la búsqueda
      const matchBusqueda = [r.producto_nombre, nombreAutor(r), r.titulo, r.comentario]
        .some((campo) => decodificarSanitizado(campo ?? '').toLowerCase().includes(texto));
      const matchEstado = filtroEstado === 'todos' || r.estado === filtroEstado;
      return matchBusqueda && matchEstado;
    }).sort((a, b) => {
      if (a.estado === 'pendiente' && b.estado !== 'pendiente') return -1;
      if (a.estado !== 'pendiente' && b.estado === 'pendiente') return 1;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [resenas, busqueda, filtroEstado]);

  /** PUT /api/resenas/:id/estado: la pantalla cambia solo si el servidor lo guardó; si no, lanza su mensaje */
  const guardarResena = async (id: number, cuerpo: Record<string, string>): Promise<void> => {
    const res = await fetch(`${API_URL}/api/resenas/${id}/estado`, {
      method: 'PUT',
      headers: encabezados(),
      body: JSON.stringify(cuerpo),
    });
    const data = await leerJson<RespuestaCambio>(res);
    if (!res.ok || !data?.success || !data.resena) {
      throw new Error(data?.message || 'No se pudo guardar la reseña. Intenta de nuevo.');
    }
    const { estado, motivo_rechazo, respuesta_negocio } = data.resena;
    setResenas(prev => prev.map(r => (r.id === id ? { ...r, estado, motivo_rechazo, respuesta_negocio } : r)));
  };

  const abrirAccion = (resena: Resena, accion: 'aprobar' | 'rechazar') => {
    setModalAccion({ resena, accion });
    setMotivoRechazo('');
    setErrorAccion(null);
  };

  const cerrarAccion = () => {
    if (!guardando) setModalAccion(null);
  };

  const procesarAccion = async () => {
    if (!modalAccion || guardando) return;
    const { resena, accion } = modalAccion;
    const motivo = motivoRechazo.trim();
    if (accion === 'rechazar' && motivo.length < MINIMO_MOTIVO) {
      setErrorAccion(`El motivo debe tener al menos ${MINIMO_MOTIVO} caracteres.`);
      return;
    }
    setGuardando(true);
    setErrorAccion(null);
    try {
      await guardarResena(resena.id, accion === 'aprobar' ? { estado: 'aprobada' } : { estado: 'rechazada', motivo_rechazo: motivo });
      setModalAccion(null);
      setMotivoRechazo('');
      mostrarToast(`Reseña ${accion === 'aprobar' ? 'aprobada' : 'rechazada'}`);
      recargarResumenTurno();
    } catch (e) {
      setErrorAccion(textoError(e));
    } finally {
      setGuardando(false);
    }
  };

  const enviarRespuesta = async (resenaId: number) => {
    const texto = respuestaTexto.trim();
    if (texto.length < MINIMO_RESPUESTA) {
      setErrorRespuesta(`La respuesta debe tener al menos ${MINIMO_RESPUESTA} caracteres.`);
      return;
    }
    setGuardando(true);
    setErrorRespuesta(null);
    try {
      await guardarResena(resenaId, { respuesta_negocio: texto });
      setRespuestaAbierta(null);
      setRespuestaTexto('');
      mostrarToast('Respuesta publicada');
    } catch (e) {
      setErrorRespuesta(textoError(e));
    } finally {
      setGuardando(false);
    }
  };

  const abrirRespuesta = (resenaId: number | null) => {
    setRespuestaAbierta(resenaId);
    setRespuestaTexto('');
    setErrorRespuesta(null);
  };

  const renderStars = (rating: number) => (
    <span role="img" aria-label={`${rating} de 5 estrellas`} className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} size={14} aria-hidden="true" className={i <= rating ? 'fill-current text-stone-700' : 'text-stone-300'} />
      ))}
    </span>
  );

  const stats = useMemo(() => {
    const aprobadas = resenas.filter(r => r.estado === 'aprobada');
    return {
      pendientes: resenas.filter(r => r.estado === 'pendiente').length,
      aprobadas: aprobadas.length,
      promedio: (aprobadas.reduce((s, r) => s + r.rating, 0) / Math.max(aprobadas.length, 1)).toFixed(1),
      sinResponder: aprobadas.filter(r => !r.respuesta_negocio).length,
    };
  }, [resenas]);

  const formatearFecha = (f: string) => new Date(f).toLocaleDateString('es-MX', {
    day: '2-digit', month: 'short', year: 'numeric', timeZone: 'America/Mexico_City',
  });

  const reintentar = () => {
    setCargando(true);
    void cargarResenas();
  };

  const hayFiltros = busqueda.trim() !== '' || filtroEstado !== 'todos';
  const sinDatos = !cargando && errorCarga !== null && resenas.length === 0;

  return (
    <div className="space-y-6">
      {incrustada ? (
        <p className="text-sm text-stone-500">{AYUDA}</p>
      ) : (
        <EncabezadoPagina titulo="Reseñas" subtitulo={AYUDA} />
      )}

      {sinDatos ? (
        <Aviso
          tono="error"
          titulo="No pudimos cargar las reseñas"
          accion={<Boton variante="secundario" icono={RefreshCw} onClick={reintentar}>Reintentar</Boton>}
        >
          {errorCarga}
        </Aviso>
      ) : (
        <>
          <FranjaKpi
            etiqueta="Resumen de reseñas"
            cargando={cargando}
            celdasCargando={4}
            cifras={[
              { etiqueta: 'Requieren revisión', valor: entero(stats.pendientes) },
              { etiqueta: 'Aprobadas', valor: entero(stats.aprobadas) },
              {
                etiqueta: 'Calificación promedio',
                valor: stats.aprobadas > 0 ? `${stats.promedio} de 5` : 'Sin datos',
                nota: 'De las reseñas aprobadas',
              },
              { etiqueta: 'Sin responder', valor: entero(stats.sinResponder) },
            ]}
          />

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <label htmlFor={`${idBase}-busqueda`} className="sr-only">Buscar por producto, cliente o contenido</label>
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" aria-hidden="true" />
              <input id={`${idBase}-busqueda`} type="search" placeholder="Buscar por producto, cliente o contenido" value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
                className={`${CAMPO} pl-9`} />
            </div>
            <label htmlFor={`${idBase}-estado`} className="sr-only">Estado de la reseña</label>
            <select id={`${idBase}-estado`} value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} className={`${CAMPO} cursor-pointer sm:w-52`}>
              <option value="todos">Todas</option>
              <option value="pendiente">Requieren revisión</option>
              <option value="aprobada">Aprobadas</option>
              <option value="rechazada">Rechazadas</option>
            </select>
          </div>

          {cargando ? (
            <div className="tarjeta-admin">
              <p role="status" className="px-4 py-12 text-center text-sm text-stone-500">Cargando reseñas…</p>
            </div>
          ) : resenasFiltradas.length === 0 ? (
            <div className="tarjeta-admin">
              <EstadoVacio
                titulo={hayFiltros ? 'Ninguna reseña coincide' : 'No hay reseñas'}
                descripcion={hayFiltros ? 'Prueba con otra búsqueda o con otro estado.' : 'Cuando un cliente califique un producto, su reseña aparecerá aquí.'}
              />
            </div>
          ) : (
            <ul className="space-y-3">
              {resenasFiltradas.map(resena => {
                const estado = ESTADOS[resena.estado] ?? { etiqueta: resena.estado, tono: 'neutro' as const };
                const idRespuesta = `${idBase}-respuesta-${resena.id}`;
                return (
                  <li key={resena.id} className="tarjeta-admin overflow-hidden">
                    {resena.estado === 'pendiente' && (
                      <p className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800 sm:px-5">
                        <ShieldAlert size={16} className="flex-shrink-0" aria-hidden="true" />
                        {motivoRetencion(resena)}: requiere revisión
                      </p>
                    )}

                    <div className="space-y-3 px-4 py-4 sm:px-5">
                      <div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="text-sm font-semibold text-stone-900">{nombreAutor(resena)}</p>
                          {renderStars(resena.rating)}
                          <Insignia tono={estado.tono}>{estado.etiqueta}</Insignia>
                          {resena.auto_aprobada && resena.estado === 'aprobada' && <Insignia>Aprobada automáticamente</Insignia>}
                        </div>
                        <p className="mt-1 text-xs text-stone-500">
                          <a href={`/producto/${resena.producto_id}`} target="_blank" rel="noopener noreferrer"
                            className="font-medium text-stone-700 hover:text-acento hover:underline">
                            {decodificarSanitizado(resena.producto_nombre)}
                          </a>
                          {resena.producto_categoria && <> · {resena.producto_categoria}</>} · {formatearFecha(resena.created_at)}
                        </p>
                      </div>

                      <div>
                        {resena.titulo && <p className="text-sm font-semibold text-stone-900">{decodificarSanitizado(resena.titulo)}</p>}
                        <p className="whitespace-pre-line text-sm text-stone-700">{decodificarSanitizado(resena.comentario)}</p>
                      </div>

                      {(resena.verificada || resena.util_count > 0) && (
                        <div className="flex flex-wrap items-center gap-3">
                          {resena.verificada && (
                            <Insignia><Check size={12} aria-hidden="true" /> Compra verificada</Insignia>
                          )}
                          {resena.util_count > 0 && (
                            <span className="inline-flex items-center gap-1 text-xs text-stone-500">
                              <ThumbsUp size={12} aria-hidden="true" /> {resena.util_count} {resena.util_count === 1 ? 'persona la encontró útil' : 'personas la encontraron útil'}
                            </span>
                          )}
                        </div>
                      )}

                      {resena.respuesta_negocio && (
                        <div className="border-l-2 border-oliva-600 pl-3">
                          <p className="text-xs font-medium text-oliva-700">Respuesta de Pier Repostería</p>
                          <p className="mt-0.5 whitespace-pre-line text-sm text-stone-700">{decodificarSanitizado(resena.respuesta_negocio)}</p>
                        </div>
                      )}

                      {resena.estado === 'rechazada' && resena.motivo_rechazo && (
                        <div className="border-l-2 border-red-300 pl-3">
                          <p className="text-xs font-medium text-red-700">Motivo del rechazo</p>
                          <p className="mt-0.5 whitespace-pre-line text-sm text-stone-700">{decodificarSanitizado(resena.motivo_rechazo)}</p>
                        </div>
                      )}

                      {respuestaAbierta === resena.id && (
                        <div className="space-y-2 rounded-lg border border-stone-200 bg-stone-50 p-3">
                          <label htmlFor={idRespuesta} className="block text-sm font-medium text-stone-700">Responder como Pier Repostería</label>
                          <textarea
                            id={idRespuesta}
                            value={respuestaTexto}
                            onChange={(e) => setRespuestaTexto(e.target.value)}
                            rows={3}
                            placeholder="Escribe tu respuesta al cliente"
                            className={CAMPO_TEXTO}
                            autoFocus
                          />
                          {errorRespuesta && <Aviso tono="error">{errorRespuesta}</Aviso>}
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-xs text-stone-500">Se ve públicamente en la página del producto.</p>
                            <div className="flex gap-2">
                              <Boton variante="secundario" disabled={guardando} onClick={() => abrirRespuesta(null)}>
                                Cancelar
                              </Boton>
                              <Boton icono={Send} cargando={guardando} onClick={() => void enviarRespuesta(resena.id)}>Publicar respuesta</Boton>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
                        {resena.estado === 'pendiente' && (
                          <div className="flex flex-wrap items-center gap-2">
                            <Boton icono={ThumbsUp} onClick={() => abrirAccion(resena, 'aprobar')}>Aprobar</Boton>
                            <Boton variante="secundario" icono={ThumbsDown} onClick={() => abrirAccion(resena, 'rechazar')}>
                              Rechazar
                            </Boton>
                          </div>
                        )}

                        {resena.estado === 'aprobada' && !resena.respuesta_negocio && respuestaAbierta !== resena.id && (
                          <Boton variante="secundario" icono={MessageCircle} onClick={() => abrirRespuesta(resena.id)}>
                            Responder como Pier Repostería
                          </Boton>
                        )}

                        {resena.estado === 'aprobada' && resena.respuesta_negocio && (
                          <span className="inline-flex items-center gap-1.5 text-sm text-oliva-700">
                            <Check size={16} aria-hidden="true" /> Respondida
                          </span>
                        )}

                        {resena.estado === 'rechazada' && (
                          <span className="inline-flex items-center gap-1.5 text-sm text-red-700">
                            <X size={16} aria-hidden="true" /> No publicada
                          </span>
                        )}

                        <a href={`/producto/${resena.producto_id}`} target="_blank" rel="noopener noreferrer"
                          className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 hover:underline">
                          <ExternalLink size={14} aria-hidden="true" /> Ver producto
                        </a>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {modalAccion && (
        <Dialogo
          abierto
          alCerrar={cerrarAccion}
          bloqueado={guardando}
          titulo={modalAccion.accion === 'aprobar' ? 'Aprobar reseña' : 'Rechazar reseña'}
          descripcion={`De ${nombreAutor(modalAccion.resena)} · ${decodificarSanitizado(modalAccion.resena.producto_nombre)}`}
          tamano="sm"
          pie={
            <>
              <Boton variante="secundario" disabled={guardando} onClick={cerrarAccion}>Cancelar</Boton>
              <Boton
                variante={modalAccion.accion === 'aprobar' ? 'principal' : 'peligro'}
                cargando={guardando}
                onClick={() => void procesarAccion()}
              >
                {modalAccion.accion === 'aprobar' ? 'Aprobar' : 'Rechazar'}
              </Boton>
            </>
          }
        >
          <div className="space-y-4">
            <p className="whitespace-pre-line rounded-lg bg-stone-50 p-3 text-stone-700">«{decodificarSanitizado(modalAccion.resena.comentario)}»</p>
            {modalAccion.accion === 'aprobar' ? (
              <p>Se verá públicamente en la página del producto.</p>
            ) : (
              <div>
                <label htmlFor={`${idBase}-motivo`} className="block text-sm font-medium text-stone-700">Motivo del rechazo</label>
                <textarea id={`${idBase}-motivo`} value={motivoRechazo} onChange={(e) => setMotivoRechazo(e.target.value)}
                  rows={3} placeholder={`Explica por qué se rechaza (mínimo ${MINIMO_MOTIVO} caracteres)`}
                  className={`${CAMPO_TEXTO} mt-1.5`} />
                <p className="mt-1 text-xs tabular-nums text-stone-500">{motivoRechazo.trim().length} de {MINIMO_MOTIVO} caracteres como mínimo</p>
              </div>
            )}
            {errorAccion && <Aviso tono="error">{errorAccion}</Aviso>}
          </div>
        </Dialogo>
      )}

      {toast && (
        <Aviso key={toast.id} flotante tono="exito" autoCerrarMs={3500} alCerrar={() => setToast(null)}>
          {toast.mensaje}
        </Aviso>
      )}
    </div>
  );
};

export default GestionResenas;
