import { Check, ExternalLink, EyeOff, RefreshCw, ShieldCheck, Star } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Aviso, { type TonoAviso } from '../../../components/admin/Aviso';
import Boton from '../../../components/admin/Boton';
import Dialogo from '../../../components/admin/Dialogo';
import EstadoVacio from '../../../components/admin/EstadoVacio';
import Insignia from '../../../components/admin/Insignia';
import { useAutoRefresh } from '../../../hooks/useAutoRefresh';
import { decodificarSanitizado } from '../../../utils/etiquetasAuditoria';
import { API_URL, encabezados, textoError } from '../ventas/utilidadesVentas';

// Reportes de contenido: la pestaña Reportes de Atención a clientes en los
// tres paneles. Lo que los clientes reportan desde la app (Google Play lo
// pide), una tarjeta por reseña o comentario de Novedades con todos sus
// reportes. Retirar deja de publicar la reseña (con el motivo que se le
// avisa a su autor) u oculta el comentario; mantener descarta los reportes.
// API: GET y PUT /api/reportes-contenido (reportesContenidoRoutes.js).

type TipoContenido = 'resena' | 'comentario';
type EstadoReportes = 'pendiente' | 'atendido' | 'descartado';
type Motivo = 'ofensivo' | 'spam' | 'datos_personales' | 'fuera_de_tema' | 'otro';

interface Reporte {
  motivo: Motivo;
  detalle: string | null;
  created_at: string;
}

/** Un contenido con sus reportes de un estado (GET /api/reportes-contenido) */
interface ContenidoReportado {
  tipo: TipoContenido;
  contenido_id: number;
  total: number;
  ultimo_reporte: string;
  atendido_at: string | null;
  atendido_por_nombre: string | null;
  reportes: Reporte[];
  /** Sigue publicado: la reseña aprobada o el comentario sin ocultar */
  visible: boolean;
  texto: string | null;
  titulo: string | null;
  rating: number | null;
  publicado_at: string | null;
  autor: string | null;
  /** Comentario del personal, publicado como Pier Repostería */
  es_oficial: boolean;
  producto_id: number | null;
  producto_nombre: string | null;
  publicacion_id: number | null;
  publicacion_texto: string | null;
}

interface RespuestaLista {
  success?: boolean;
  message?: string;
  reportes?: ContenidoReportado[];
}

interface RespuestaAccion {
  success?: boolean;
  message?: string;
}

interface Toast {
  id: number;
  mensaje: string;
  tono: TonoAviso;
}

/** JSON de la respuesta; null si el cuerpo no se puede leer */
async function leerJson<T>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

const MOTIVOS: Record<Motivo, string> = {
  ofensivo: 'Ofensivo',
  spam: 'Spam o publicidad',
  datos_personales: 'Datos personales',
  fuera_de_tema: 'Fuera de tema',
  otro: 'Otro motivo',
};

const FILTROS: Record<EstadoReportes, string> = {
  pendiente: 'Por atender',
  atendido: 'Atendidos',
  descartado: 'Descartados',
};
const esEstado = (valor: string): valor is EstadoReportes => Object.keys(FILTROS).includes(valor);

// Lo que se le avisa al autor de una reseña retirada (el servidor pide lo mismo)
const MINIMO_MOTIVO = 10;
const MAXIMO_MOTIVO = 500;

const AYUDA = 'Lo que los clientes reportan desde la app. Retira lo que no cumpla las reglas o mantenlo publicado.';

const CAMPO =
  'h-9 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 ' +
  'focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/15';
const CAMPO_TEXTO =
  'block w-full resize-none rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 ' +
  'focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/15';

const llave = (c: ContenidoReportado): string => `${c.tipo}-${c.contenido_id}`;

const formatearFecha = (f: string): string => new Date(f).toLocaleString('es-MX', {
  day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'America/Mexico_City',
});

const cantidad = (n: number): string => `${n} ${n === 1 ? 'reporte' : 'reportes'}`;

/** Quién lo publicó: los comentarios del personal salen como Pier Repostería */
const nombreAutor = (c: ContenidoReportado): string =>
  c.es_oficial ? 'Pier Repostería' : decodificarSanitizado(c.autor ?? '') || 'Cliente';

/** Cuántas veces se reportó por cada motivo, del más repetido al menos */
function conteoMotivos(reportes: Reporte[]): [Motivo, number][] {
  const conteo = new Map<Motivo, number>();
  for (const r of reportes) conteo.set(r.motivo, (conteo.get(r.motivo) ?? 0) + 1);
  return [...conteo.entries()].sort((a, b) => b[1] - a[1]);
}

/** Motivo para el autor que se propone al retirar una reseña; se puede cambiar */
function motivoSugerido(c: ContenidoReportado): string {
  const [principal] = conteoMotivos(c.reportes);
  const razon = principal ? MOTIVOS[principal[0]].toLowerCase() : 'otro motivo';
  return `Otros clientes la reportaron (${razon}) y no cumple las reglas de las reseñas.`;
}

const Estrellas = ({ rating }: { rating: number }) => (
  <span role="img" aria-label={`${rating} de 5 estrellas`} className="inline-flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map((i) => (
      <Star key={i} size={14} aria-hidden="true" className={i <= rating ? 'fill-current text-stone-700' : 'text-stone-300'} />
    ))}
  </span>
);

const ReportesContenido = () => {
  const [estado, setEstado] = useState<EstadoReportes>('pendiente');
  const [contenidos, setContenidos] = useState<ContenidoReportado[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [retirando, setRetirando] = useState<ContenidoReportado | null>(null);
  const [motivo, setMotivo] = useState('');
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  /** Llave del contenido que se está guardando */
  const [guardando, setGuardando] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const idBase = useId();
  // Solo vale la respuesta del último pedido: cambiar de filtro no mezcla listas
  const ultimoPedido = useRef(0);

  const cargar = useCallback(async () => {
    const pedido = ++ultimoPedido.current;
    try {
      const res = await fetch(`${API_URL}/api/reportes-contenido?estado=${estado}`, { headers: encabezados() });
      const data = await leerJson<RespuestaLista>(res);
      if (!res.ok || !data?.success || !Array.isArray(data.reportes)) {
        throw new Error(data?.message || 'No se pudieron cargar los reportes.');
      }
      if (pedido !== ultimoPedido.current) return;
      setContenidos(data.reportes);
      setErrorCarga(null);
    } catch (e) {
      if (pedido === ultimoPedido.current) setErrorCarga(textoError(e));
    } finally {
      if (pedido === ultimoPedido.current) setCargando(false);
    }
  }, [estado]);
  useEffect(() => { void cargar(); }, [cargar]);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(cargar, 60000);

  const cambiarFiltro = (valor: string) => {
    if (!esEstado(valor) || valor === estado) return;
    setEstado(valor);
    setContenidos([]);
    setErrorCarga(null);
    setCargando(true);
  };

  const reintentar = () => {
    setCargando(true);
    void cargar();
  };

  const avisar = (mensaje: string, tono: TonoAviso = 'exito') => setToast({ id: Date.now(), mensaje, tono });

  /** PUT /api/reportes-contenido/:tipo/:id; si sale bien, el contenido sale de la lista. Lanza el mensaje del servidor */
  const atender = async (c: ContenidoReportado, accion: 'retirar' | 'mantener', motivoAutor?: string): Promise<void> => {
    const res = await fetch(`${API_URL}/api/reportes-contenido/${c.tipo}/${c.contenido_id}`, {
      method: 'PUT',
      headers: encabezados(),
      body: JSON.stringify(motivoAutor ? { accion, motivo: motivoAutor } : { accion }),
    });
    const data = await leerJson<RespuestaAccion>(res);
    // 409: otra persona ya los atendió; la lista se pone al día
    if (res.status === 409) void cargar();
    if (!res.ok || !data?.success) throw new Error(data?.message || 'No se pudo guardar. Intenta de nuevo.');
    setContenidos((prev) => prev.filter((x) => llave(x) !== llave(c)));
    avisar(data.message || 'Reportes atendidos');
  };

  /** Mantener publicado, o cerrar los reportes de lo que ya no se ve: sin diálogo */
  const atenderDirecto = async (c: ContenidoReportado, accion: 'retirar' | 'mantener') => {
    if (guardando) return;
    setGuardando(llave(c));
    try {
      await atender(c, accion);
    } catch (e) {
      avisar(textoError(e), 'error');
    } finally {
      setGuardando(null);
    }
  };

  const abrirRetiro = (c: ContenidoReportado) => {
    setRetirando(c);
    setMotivo(c.tipo === 'resena' ? motivoSugerido(c) : '');
    setErrorAccion(null);
  };

  const cerrarRetiro = () => {
    if (!guardando) setRetirando(null);
  };

  const confirmarRetiro = async () => {
    if (!retirando || guardando) return;
    const texto = motivo.trim();
    const esResena = retirando.tipo === 'resena';
    if (esResena && (texto.length < MINIMO_MOTIVO || texto.length > MAXIMO_MOTIVO)) {
      setErrorAccion(`El motivo debe tener de ${MINIMO_MOTIVO} a ${MAXIMO_MOTIVO} caracteres.`);
      return;
    }
    setGuardando(llave(retirando));
    setErrorAccion(null);
    try {
      await atender(retirando, 'retirar', esResena ? texto : undefined);
      setRetirando(null);
    } catch (e) {
      setErrorAccion(textoError(e));
    } finally {
      setGuardando(null);
    }
  };

  const acciones = (c: ContenidoReportado) => {
    if (estado !== 'pendiente') {
      return (
        <p className="text-sm text-stone-600">
          {estado === 'atendido' ? 'Atendido' : 'Descartado'}
          {c.atendido_por_nombre && <> por {decodificarSanitizado(c.atendido_por_nombre)}</>}
          {c.atendido_at && <> · {formatearFecha(c.atendido_at)}</>}
        </p>
      );
    }
    const ocupado = guardando === llave(c);
    const bloqueado = guardando !== null && !ocupado;
    if (!c.visible) {
      return (
        <Boton icono={Check} cargando={ocupado} disabled={bloqueado} onClick={() => void atenderDirecto(c, 'retirar')}>
          Marcar como atendido
        </Boton>
      );
    }
    return (
      <>
        <Boton variante="peligro" icono={EyeOff} disabled={guardando !== null} onClick={() => abrirRetiro(c)}>
          {c.tipo === 'resena' ? 'Retirar reseña' : 'Ocultar comentario'}
        </Boton>
        <Boton variante="secundario" icono={Check} cargando={ocupado} disabled={bloqueado} onClick={() => void atenderDirecto(c, 'mantener')}>
          Mantener publicado
        </Boton>
      </>
    );
  };

  const sinDatos = !cargando && errorCarga !== null && contenidos.length === 0;
  const totalReportes = contenidos.reduce((suma, c) => suma + c.total, 0);

  return (
    <div className="space-y-6">
      <p className="text-sm text-stone-500">{AYUDA}</p>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="sm:w-52">
          <label htmlFor={`${idBase}-estado`} className="sr-only">Qué reportes ver</label>
          <select id={`${idBase}-estado`} value={estado} onChange={(e) => cambiarFiltro(e.target.value)} className={`${CAMPO} cursor-pointer`}>
            {Object.entries(FILTROS).map(([valor, etiqueta]) => <option key={valor} value={valor}>{etiqueta}</option>)}
          </select>
        </div>
        {!cargando && contenidos.length > 0 && (
          <p className="text-sm tabular-nums text-stone-500">
            {contenidos.length} {contenidos.length === 1 ? 'contenido' : 'contenidos'} · {cantidad(totalReportes)}
          </p>
        )}
      </div>

      {sinDatos ? (
        <Aviso
          tono="error"
          titulo="No pudimos cargar los reportes"
          accion={<Boton variante="secundario" icono={RefreshCw} onClick={reintentar}>Reintentar</Boton>}
        >
          {errorCarga}
        </Aviso>
      ) : cargando ? (
        <div className="tarjeta-admin">
          <p role="status" className="px-4 py-12 text-center text-sm text-stone-500">Cargando reportes…</p>
        </div>
      ) : contenidos.length === 0 ? (
        <div className="tarjeta-admin">
          <EstadoVacio
            icono={ShieldCheck}
            titulo={estado === 'pendiente' ? 'No hay reportes por atender' : `No hay reportes ${FILTROS[estado].toLowerCase()}`}
            descripcion={estado === 'pendiente' ? 'Cuando un cliente reporte una reseña o un comentario desde la app, aparecerá aquí.' : undefined}
          />
        </div>
      ) : (
        <ul className="space-y-3">
          {contenidos.map((c) => {
            const detalles = c.reportes.filter((r) => r.detalle);
            return (
              <li key={llave(c)} className="tarjeta-admin overflow-hidden">
                {estado === 'pendiente' && !c.visible && (
                  <p className="flex items-center gap-2 border-b border-stone-200 bg-stone-50 px-4 py-2 text-sm text-stone-600 sm:px-5">
                    <EyeOff size={16} className="flex-shrink-0" aria-hidden="true" />
                    Ya no está publicado: solo falta cerrar sus reportes.
                  </p>
                )}

                <div className="space-y-3 px-4 py-4 sm:px-5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <Insignia>{c.tipo === 'resena' ? 'Reseña' : 'Comentario en Novedades'}</Insignia>
                    <span className="text-sm font-semibold text-stone-900">{cantidad(c.total)}</span>
                    {conteoMotivos(c.reportes).map(([m, n]) => (
                      <Insignia key={m}>{MOTIVOS[m]}{n > 1 ? ` ×${n}` : ''}</Insignia>
                    ))}
                    <span className="text-xs text-stone-500 sm:ml-auto">Último: {formatearFecha(c.ultimo_reporte)}</span>
                  </div>

                  <div className="rounded-lg border border-stone-200 bg-stone-50 p-3">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="text-sm font-semibold text-stone-900">{nombreAutor(c)}</p>
                      {c.rating !== null && <Estrellas rating={c.rating} />}
                      {c.publicado_at && <span className="text-xs text-stone-500">{formatearFecha(c.publicado_at)}</span>}
                    </div>
                    {c.titulo && <p className="mt-1 text-sm font-semibold text-stone-900">{decodificarSanitizado(c.titulo)}</p>}
                    <p className="mt-1 whitespace-pre-line break-words text-sm text-stone-700">{decodificarSanitizado(c.texto ?? '')}</p>
                    <p className="mt-2 text-xs text-stone-500">
                      {c.tipo === 'resena' && c.producto_id !== null ? (
                        <a href={`/producto/${c.producto_id}`} target="_blank" rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-stone-700 hover:text-acento hover:underline">
                          {decodificarSanitizado(c.producto_nombre ?? 'Ver producto')} <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      ) : (
                        <>En la publicación «{c.publicacion_texto ? decodificarSanitizado(c.publicacion_texto) : `#${c.publicacion_id}`}»</>
                      )}
                    </p>
                  </div>

                  {detalles.length > 0 && (
                    <ul className="space-y-1.5" aria-label="Lo que escribieron quienes reportaron">
                      {detalles.map((r, i) => (
                        <li key={`${r.created_at}-${i}`} className="border-l-2 border-stone-300 pl-3 text-sm text-stone-700">
                          «{decodificarSanitizado(r.detalle ?? '')}»
                          <span className="block text-xs text-stone-500">{MOTIVOS[r.motivo]} · {formatearFecha(r.created_at)}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3">{acciones(c)}</div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {retirando && (
        <Dialogo
          abierto
          alCerrar={cerrarRetiro}
          bloqueado={guardando !== null}
          titulo={retirando.tipo === 'resena' ? 'Retirar reseña' : 'Ocultar comentario'}
          descripcion={`De ${nombreAutor(retirando)} · ${cantidad(retirando.total)}`}
          tamano="sm"
          pie={
            <>
              <Boton variante="secundario" disabled={guardando !== null} onClick={cerrarRetiro}>Cancelar</Boton>
              <Boton variante="peligro" cargando={guardando !== null} onClick={() => void confirmarRetiro()}>
                {retirando.tipo === 'resena' ? 'Retirar reseña' : 'Ocultar comentario'}
              </Boton>
            </>
          }
        >
          <div className="space-y-4">
            <p className="whitespace-pre-line break-words rounded-lg bg-stone-50 p-3 text-stone-700">«{decodificarSanitizado(retirando.texto ?? '')}»</p>
            {retirando.tipo === 'resena' ? (
              <div>
                <label htmlFor={`${idBase}-motivo`} className="block text-sm font-medium text-stone-700">Motivo para su autor</label>
                <textarea id={`${idBase}-motivo`} value={motivo} onChange={(e) => setMotivo(e.target.value)}
                  rows={3} maxLength={MAXIMO_MOTIVO} className={`${CAMPO_TEXTO} mt-1.5`} />
                <p className="mt-1 text-xs text-stone-500">Le llega en sus notificaciones. La reseña deja de verse en la página del producto.</p>
              </div>
            ) : (
              <p>El comentario deja de verse en Novedades. Su autor no recibe aviso.</p>
            )}
            {errorAccion && <Aviso tono="error">{errorAccion}</Aviso>}
          </div>
        </Dialogo>
      )}

      {toast && (
        <Aviso key={toast.id} flotante tono={toast.tono} autoCerrarMs={3500} alCerrar={() => setToast(null)}>
          {toast.mensaje}
        </Aviso>
      )}
    </div>
  );
};

export default ReportesContenido;
