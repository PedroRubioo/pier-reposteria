import {
  Banknote, Camera, MessageCircle, Phone, RefreshCw, Search, Send, ThumbsDown, ThumbsUp, type LucideIcon,
} from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import Dialogo from '../../components/admin/Dialogo';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import EstadoVacio from '../../components/admin/EstadoVacio';
import FranjaKpi from '../../components/admin/FranjaKpi';
import Insignia, { type TonoInsignia } from '../../components/admin/Insignia';
import { clasesTabla } from '../../components/admin/clasesTabla';
import { useAuth } from '../../context/AuthContext';
import {
  API_URL, aNumero, diaHuejutla, diasDelRango, encabezados, entero, fechaMedia, pesos, textoError,
} from '../../direccion/componentes/ventas/utilidadesVentas';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { decodificarSanitizado } from '../../utils/etiquetasAuditoria';
import { enlacesContacto, recargarResumenTurno, useAreaPersonal } from '../turno/turno';

type EstadoReembolso = 'pendiente' | 'en_revision' | 'aprobado' | 'rechazado' | 'procesado';

interface Reembolso {
  id: number;
  pedido_numero: string;
  cliente_nombre: string;
  cliente_apellido: string | null;
  cliente_telefono: string | null;
  /** NUMERIC de PostgreSQL: puede llegar como texto */
  monto: number | string;
  motivo: string;
  descripcion: string | null;
  fotos_evidencia: string[] | null;
  estado: EstadoReembolso;
  /** Mensaje para el cliente: lo ve en su solicitud (web y app) */
  respuesta_admin: string | null;
  justificacion_rechazo: string | null;
  created_at: string;
  updated_at: string;
  /** Cuándo se hizo el pedido */
  pedido_creado: string | null;
  /** Lo pidió el mismo día de la compra (hora de Huejutla) */
  mismo_dia_compra: boolean | null;
  /** Horas entre la compra y la solicitud, con un decimal */
  horas_desde_compra: number | null;
  /** Lo generó el sistema al cancelar o rechazar un pedido pagado */
  automatico: boolean;
}

/** Lo que cambia con cada paso (el PUT responde la fila completa de la solicitud) */
type CambioReembolso = Pick<Reembolso, 'estado' | 'respuesta_admin' | 'justificacion_rechazo' | 'updated_at'>;

interface RespuestaLista {
  success?: boolean;
  message?: string;
  reembolsos?: Reembolso[];
}

interface RespuestaPaso {
  success?: boolean;
  message?: string;
  reembolso?: CambioReembolso;
}

/** JSON de la respuesta; null si el cuerpo no se puede leer */
async function leerJson<T>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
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

// Color solo para el estado (contrato §1): lo que espera una decisión en
// ámbar, lo resuelto a favor en oliva y lo rechazado en rojo
const ESTADOS: Record<EstadoReembolso, { etiqueta: string; tono: TonoInsignia }> = {
  pendiente: { etiqueta: 'Pendiente', tono: 'aviso' },
  en_revision: { etiqueta: 'En revisión', tono: 'aviso' },
  aprobado: { etiqueta: 'Aprobado', tono: 'positivo' },
  rechazado: { etiqueta: 'Rechazado', tono: 'peligro' },
  procesado: { etiqueta: 'Devuelto', tono: 'positivo' },
};

const estadoDe = (estado: string): { etiqueta: string; tono: TonoInsignia } =>
  ESTADOS[estado as EstadoReembolso] ?? { etiqueta: estado, tono: 'neutro' };

type Filtro = 'todos' | EstadoReembolso;

const FILTROS: readonly { valor: Filtro; etiqueta: string }[] = [
  { valor: 'todos', etiqueta: 'Todos los estados' },
  { valor: 'pendiente', etiqueta: 'Pendientes' },
  { valor: 'en_revision', etiqueta: 'En revisión' },
  { valor: 'aprobado', etiqueta: 'Aprobados' },
  { valor: 'procesado', etiqueta: 'Devueltos' },
  { valor: 'rechazado', etiqueta: 'Rechazados' },
];

// ── Pasos de una solicitud (contrato §3.7 y §4.10) ──

type Accion = 'revision' | 'rechazar' | 'aprobar' | 'devolver';

interface PasoReembolso {
  /** Botón del detalle y del diálogo */
  etiqueta: string;
  titulo: string;
  icono: LucideIcon;
  /** Aviso cuando el servidor lo confirma */
  hecho: (pedido: string) => string;
}

const PASOS: Record<Accion, PasoReembolso> = {
  revision: {
    etiqueta: 'Pasar a revisión', titulo: 'Pasar a revisión', icono: Send,
    hecho: (pedido) => `La solicitud del pedido ${pedido} pasó a revisión`,
  },
  rechazar: {
    etiqueta: 'Rechazar', titulo: 'Rechazar reembolso', icono: ThumbsDown,
    hecho: (pedido) => `Reembolso del pedido ${pedido} rechazado`,
  },
  aprobar: {
    etiqueta: 'Aprobar', titulo: 'Aprobar reembolso', icono: ThumbsUp,
    hecho: (pedido) => `Reembolso del pedido ${pedido} aprobado`,
  },
  devolver: {
    etiqueta: 'Marcar como devuelto', titulo: 'Marcar como devuelto', icono: Banknote,
    hecho: (pedido) => `Reembolso del pedido ${pedido} marcado como devuelto`,
  },
};

/**
 * Pasos que se ofrecen en cada estado: los mismos que valida el servidor. El
 * mostrador solo pasa a revisión; aprobar mueve dinero y lo deciden gerencia
 * o dirección. Rechazado y devuelto son finales.
 */
const pasosDisponibles = (estado: EstadoReembolso, decide: boolean): Accion[] => {
  if (estado === 'pendiente') return decide ? ['revision', 'rechazar', 'aprobar'] : ['revision'];
  if (!decide) return [];
  if (estado === 'en_revision') return ['rechazar', 'aprobar'];
  if (estado === 'aprobado') return ['devolver'];
  return [];
};

const MENSAJE_REVISION = 'Recibimos tu solicitud; gerencia la revisará hoy.';
const MINIMO_RECHAZO = 20;

/** Texto con el que abre el diálogo: aprobar y devolver parten del mensaje que ya ve el cliente */
const notaInicial = (accion: Accion, r: Reembolso): string => {
  if (accion === 'revision') return MENSAJE_REVISION;
  if (accion === 'rechazar') return '';
  return r.respuesta_admin ? decodificarSanitizado(r.respuesta_admin) : '';
};

/** Cuerpo del PUT. Devolver sin mensaje conserva el de la aprobación (el servidor no lo borra) */
const cuerpoDelPaso = (accion: Accion, texto: string): Record<string, string> => {
  if (accion === 'revision') return texto ? { estado: 'en_revision', respuesta_admin: texto } : { estado: 'en_revision' };
  if (accion === 'aprobar') return { estado: 'aprobado', respuesta_admin: texto || 'Reembolso aprobado' };
  if (accion === 'rechazar') return { estado: 'rechazado', justificacion_rechazo: texto };
  return texto ? { estado: 'procesado', respuesta_admin: texto } : { estado: 'procesado' };
};

// ── Cuándo lo pidió ──

/** Días de calendario (hora de Huejutla) entre la compra y la solicitud; null si falta una fecha */
const diasDespuesDeCompra = (r: Reembolso): number | null => {
  const compra = r.pedido_creado ? diaHuejutla(r.pedido_creado) : '';
  const solicitud = diaHuejutla(r.created_at);
  if (!compra || !solicitud) return null;
  return Math.max(0, diasDelRango(compra, solicitud) - 1);
};

/** Columna «Solicitado»: un reembolso automático no se mide contra la política */
const solicitadoDe = (r: Reembolso): { etiqueta: string; tono: TonoInsignia } => {
  if (r.automatico) return { etiqueta: 'Automático por cancelación', tono: 'neutro' };
  if (r.mismo_dia_compra) return { etiqueta: 'El mismo día', tono: 'positivo' };
  const dias = diasDespuesDeCompra(r);
  // Sin la fecha de la compra, las horas dan la cuenta (al menos un día)
  const n = dias !== null && dias > 0 ? dias : Math.max(1, Math.ceil((r.horas_desde_compra ?? 0) / 24));
  return { etiqueta: `${n} día${n === 1 ? '' : 's'} después`, tono: 'aviso' };
};

const HORAS = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });

const textoHoras = (horas: number | null): string | null => {
  if (horas === null || !Number.isFinite(horas)) return null;
  return horas < 1 ? 'Menos de una hora después de la compra.' : `${HORAS.format(horas)} h después de la compra.`;
};

const montoDe = (r: Reembolso): string => pesos(aNumero(r.monto));

const fechaDe = (iso: string): string => fechaMedia(diaHuejutla(iso));

const nombreCliente = (r: Reembolso): string =>
  decodificarSanitizado([r.cliente_nombre, r.cliente_apellido].filter(Boolean).join(' ')) || 'Cliente';

const CAMPO =
  'h-9 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 ' +
  'focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/15';
const CAMPO_TEXTO =
  'block w-full resize-none rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 ' +
  'focus:border-acento focus:outline-none focus:ring-2 focus:ring-acento/15';

/** Teléfono del cliente para llamar o escribirle por WhatsApp; nada si no tiene uno completo */
const ContactoCliente = ({ telefono }: { telefono: string | null }) => {
  const enlaces = enlacesContacto(telefono);
  if (!enlaces || !telefono) return null;
  return (
    <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-normal">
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

interface GestionReembolsosProps {
  /** Dentro de otra página que ya pone el título (Atención a clientes) */
  incrustada?: boolean;
}

// Reembolsos: la pestaña Reembolsos de Atención a clientes en los tres
// paneles. Cada paso espera al servidor y solo cambia la pantalla si sale bien.
const GestionReembolsos = ({ incrustada = false }: GestionReembolsosProps) => {
  const { user } = useAuth();
  // Los permisos salen del rol de la sesión; los enlaces, del panel que muestra la página
  const decide = user?.rol === 'gerencia' || user?.rol === 'direccion_general';
  const area = useAreaPersonal();
  const rutaPedido = (numero: string) => `${area}/pedidos?buscar=${encodeURIComponent(numero)}`;

  const [reembolsos, setReembolsos] = useState<Reembolso[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const cargarReembolsos = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/reembolsos`, { headers: encabezados() });
      const data = await leerJson<RespuestaLista>(res);
      if (!res.ok || !data?.success || !Array.isArray(data.reembolsos)) {
        throw new Error(data?.message || 'No se pudieron cargar las solicitudes de reembolso.');
      }
      setReembolsos(data.reembolsos);
      setErrorCarga(null);
    } catch (e) {
      setErrorCarga(textoError(e));
    } finally {
      setCargando(false);
    }
  }, []);
  useEffect(() => { void cargarReembolsos(); }, [cargarReembolsos]);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(cargarReembolsos, 30000);

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<Filtro>('todos');
  const [modalDetalle, setModalDetalle] = useState<Reembolso | null>(null);
  const [paso, setPaso] = useState<{ reembolso: Reembolso; accion: Accion } | null>(null);
  const [nota, setNota] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [errorPaso, setErrorPaso] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [fotoAmpliada, setFotoAmpliada] = useState<string | null>(null);
  const idBusqueda = useId();
  const idEstado = useId();
  const idNota = useId();

  const mostrarToast = useCallback((mensaje: string, tono: Toast['tono']) => {
    setToast({ id: Date.now(), mensaje, tono });
  }, []);

  const reembolsosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return reembolsos.filter(r => {
      const matchBusqueda = r.pedido_numero.toLowerCase().includes(texto) || nombreCliente(r).toLowerCase().includes(texto);
      const matchEstado = filtroEstado === 'todos' || r.estado === filtroEstado;
      return matchBusqueda && matchEstado;
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [reembolsos, busqueda, filtroEstado]);

  const abrirPaso = (reembolso: Reembolso, accion: Accion) => {
    setPaso({ reembolso, accion });
    setNota(notaInicial(accion, reembolso));
    setErrorPaso(null);
  };

  const cerrarPaso = () => {
    if (!guardando) setPaso(null);
  };

  const confirmarPaso = async () => {
    if (!paso || guardando) return;
    const { reembolso, accion } = paso;
    const texto = nota.trim();
    if (accion === 'rechazar' && texto.length < MINIMO_RECHAZO) {
      setErrorPaso(`La justificación debe tener al menos ${MINIMO_RECHAZO} caracteres.`);
      return;
    }
    setGuardando(true);
    setErrorPaso(null);
    try {
      const res = await fetch(`${API_URL}/api/reembolsos/${reembolso.id}`, {
        method: 'PUT',
        headers: encabezados(),
        body: JSON.stringify(cuerpoDelPaso(accion, texto)),
      });
      const data = await leerJson<RespuestaPaso>(res);
      if (res.ok && data?.success && data.reembolso) {
        const { estado, respuesta_admin, justificacion_rechazo, updated_at } = data.reembolso;
        setReembolsos(previos => previos.map(r => (
          r.id === reembolso.id ? { ...r, estado, respuesta_admin, justificacion_rechazo, updated_at } : r
        )));
        setPaso(null);
        setModalDetalle(null);
        mostrarToast(PASOS[accion].hecho(reembolso.pedido_numero), 'exito');
        recargarResumenTurno();
        return;
      }
      // Otra persona ya la cambió (o ya no existe): su mensaje y la lista al día
      if (res.status === 409 || res.status === 404) {
        setPaso(null);
        setModalDetalle(null);
        mostrarToast(data?.message || 'Otra persona ya cambió esta solicitud.', 'error');
        void cargarReembolsos();
        return;
      }
      setErrorPaso(data?.message || 'No se pudo guardar el cambio. Intenta de nuevo.');
    } catch (e) {
      setErrorPaso(textoError(e));
    } finally {
      setGuardando(false);
    }
  };

  const reintentar = () => {
    setCargando(true);
    void cargarReembolsos();
  };

  const stats = useMemo(() => {
    const cuantos = (estado: EstadoReembolso) => reembolsos.filter(r => r.estado === estado).length;
    return {
      pendientes: cuantos('pendiente'),
      enRevision: cuantos('en_revision'),
      porDevolver: cuantos('aprobado'),
      reembolsado: reembolsos
        .filter(r => r.estado === 'aprobado' || r.estado === 'procesado')
        .reduce((s, r) => s + aNumero(r.monto), 0),
    };
  }, [reembolsos]);

  const hayFiltros = busqueda.trim() !== '' || filtroEstado !== 'todos';
  const sinDatos = !cargando && errorCarga !== null && reembolsos.length === 0;
  const fotosDetalle = modalDetalle && Array.isArray(modalDetalle.fotos_evidencia) ? modalDetalle.fotos_evidencia : [];
  const pasosDetalle = modalDetalle ? pasosDisponibles(modalDetalle.estado, decide) : [];

  const solicitudDetalle = (r: Reembolso) => {
    const horas = textoHoras(r.horas_desde_compra);
    if (r.automatico) {
      return (
        <Aviso titulo="Reembolso automático por cancelación">
          Lo generó el sistema al cancelar o rechazar un pedido pagado: no se mide contra la política de reembolso.
        </Aviso>
      );
    }
    if (r.mismo_dia_compra) {
      return (
        <Aviso tono="exito" titulo="Lo pidió el mismo día de la compra">
          {horas} Cumple con la política: el mismo día.
        </Aviso>
      );
    }
    return (
      <Aviso tono="aviso" titulo={`Lo pidió ${solicitadoDe(r).etiqueta.toLowerCase()} de la compra`}>
        {horas} La política admite solicitudes del mismo día.
      </Aviso>
    );
  };

  const textosNota = (accion: Accion) => {
    if (accion === 'rechazar') {
      return {
        etiqueta: 'Justificación del rechazo',
        ayuda: `${nota.trim().length} de ${MINIMO_RECHAZO} caracteres como mínimo. El cliente la verá en su solicitud.`,
        ejemplo: `Explica el motivo del rechazo (mínimo ${MINIMO_RECHAZO} caracteres)`,
      };
    }
    if (accion === 'devolver') {
      return {
        etiqueta: 'Mensaje para el cliente (opcional)',
        ayuda: 'Puedes agregar la referencia de la devolución en Stripe. Si lo dejas vacío, se conserva el mensaje actual.',
        ejemplo: 'Por ejemplo, la referencia de Stripe',
      };
    }
    return {
      etiqueta: 'Mensaje para el cliente',
      ayuda: accion === 'aprobar'
        ? 'Lo verá en su solicitud. Si lo dejas vacío, dirá «Reembolso aprobado».'
        : 'Lo verá en su solicitud.',
      ejemplo: 'Escribe el mensaje para el cliente',
    };
  };
  const textosPaso = paso ? textosNota(paso.accion) : null;

  return (
    <div className="space-y-6">
      {!incrustada && (
        <EncabezadoPagina
          titulo="Reembolsos"
          subtitulo="Solicitudes de reembolso de los clientes: revisa la evidencia y da seguimiento a cada una."
        />
      )}

      {sinDatos ? (
        <Aviso
          tono="error"
          titulo="No pudimos cargar las solicitudes"
          accion={<Boton variante="secundario" icono={RefreshCw} onClick={reintentar}>Reintentar</Boton>}
        >
          {errorCarga}
        </Aviso>
      ) : (
        <>
          <FranjaKpi
            etiqueta="Resumen de reembolsos"
            cargando={cargando}
            celdasCargando={4}
            cifras={[
              { etiqueta: 'Pendientes', valor: entero(stats.pendientes) },
              { etiqueta: 'En revisión', valor: entero(stats.enRevision) },
              { etiqueta: 'Aprobados sin devolver', valor: entero(stats.porDevolver), nota: 'Falta marcarlos como devueltos' },
              { etiqueta: 'Total reembolsado', valor: pesos(stats.reembolsado), nota: 'Aprobados y devueltos' },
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
            <select
              id={idEstado}
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(FILTROS.find(f => f.valor === e.target.value)?.valor ?? 'todos')}
              className={`${CAMPO} cursor-pointer sm:w-52`}
            >
              {FILTROS.map(f => <option key={f.valor} value={f.valor}>{f.etiqueta}</option>)}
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
                    <th scope="col" className={`${clasesTabla.th} hidden md:table-cell`}>Solicitado</th>
                    <th scope="col" className={clasesTabla.th}>Estado</th>
                    <th scope="col" className={clasesTabla.th}><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody className={clasesTabla.cuerpo}>
                  {reembolsosFiltrados.map(r => {
                    const estado = estadoDe(r.estado);
                    const solicitado = solicitadoDe(r);
                    return (
                      <tr key={r.id} className={clasesTabla.fila}>
                        <td className={clasesTabla.tdPrincipal}>
                          <Link to={rutaPedido(r.pedido_numero)} className="whitespace-nowrap hover:text-acento hover:underline">{r.pedido_numero}</Link>
                          <span className="block text-xs font-normal text-stone-500">{fechaDe(r.created_at)}</span>
                        </td>
                        <td className={`${clasesTabla.td} hidden md:table-cell`}>
                          {nombreCliente(r)}
                          <ContactoCliente telefono={r.cliente_telefono} />
                        </td>
                        <td className={`${clasesTabla.td} hidden lg:table-cell`}>{motivoLegible(r.motivo)}</td>
                        <td className={`${clasesTabla.tdNumero} font-medium text-stone-900`}>{montoDe(r)}</td>
                        <td className={`${clasesTabla.td} hidden md:table-cell`}>
                          <Insignia tono={solicitado.tono}>{solicitado.etiqueta}</Insignia>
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
        </>
      )}

      {/* Los diálogos que se abren encima van antes que el detalle: al
          confirmar un paso se cierran los dos a la vez y así cada uno
          devuelve la página como la encontró */}
      {paso && textosPaso && (
        <Dialogo
          abierto
          alCerrar={cerrarPaso}
          bloqueado={guardando}
          titulo={PASOS[paso.accion].titulo}
          descripcion={`Pedido ${paso.reembolso.pedido_numero} · ${montoDe(paso.reembolso)}`}
          tamano="sm"
          pie={
            <>
              <Boton variante="secundario" onClick={cerrarPaso} disabled={guardando}>Cancelar</Boton>
              <Boton
                variante={paso.accion === 'rechazar' ? 'peligro' : 'principal'}
                cargando={guardando}
                onClick={() => void confirmarPaso()}
              >
                {PASOS[paso.accion].etiqueta}
              </Boton>
            </>
          }
        >
          <div className="space-y-4">
            {paso.accion === 'aprobar' && (
              <p>
                Aprobar registra la decisión y avisa al cliente; la devolución del dinero se hace en Stripe. Cuando la
                hagas, márcala como devuelta.
              </p>
            )}
            {paso.accion === 'devolver' && (
              <p>
                Esto solo registra la devolución: hazla primero en Stripe por{' '}
                <span className="font-semibold text-stone-900">{montoDe(paso.reembolso)}</span>.
              </p>
            )}
            <div>
              <label htmlFor={idNota} className="block text-sm font-medium text-stone-700">{textosPaso.etiqueta}</label>
              <textarea
                id={idNota}
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                rows={3}
                placeholder={textosPaso.ejemplo}
                className={`${CAMPO_TEXTO} mt-1.5`}
              />
              <p className={`mt-1 text-xs text-stone-500 ${paso.accion === 'rechazar' ? 'tabular-nums' : ''}`}>{textosPaso.ayuda}</p>
            </div>
            {errorPaso && <Aviso tono="error">{errorPaso}</Aviso>}
          </div>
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
              Recibida el {fechaDe(modalDetalle.created_at)} ·{' '}
              <Link to={rutaPedido(modalDetalle.pedido_numero)} className="font-medium text-acento hover:underline">Ver pedido</Link>
            </>
          }
          tamano="lg"
          pie={pasosDetalle.length > 0 ? (
            <>
              {pasosDetalle.map((accion, i) => (
                <Boton
                  key={accion}
                  variante={i === pasosDetalle.length - 1 ? 'principal' : 'secundario'}
                  icono={PASOS[accion].icono}
                  onClick={() => abrirPaso(modalDetalle, accion)}
                >
                  {PASOS[accion].etiqueta}
                </Boton>
              ))}
            </>
          ) : undefined}
        >
          <div className="space-y-5">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
              <div className="min-w-0">
                <dt className="text-xs text-stone-500">Cliente</dt>
                <dd className="mt-0.5 font-medium text-stone-900">{nombreCliente(modalDetalle)}</dd>
                <dd><ContactoCliente telefono={modalDetalle.cliente_telefono} /></dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Monto</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums text-stone-900">{montoDe(modalDetalle)}</dd>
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

            {modalDetalle.descripcion && (
              <div>
                <p className="text-xs text-stone-500">Descripción</p>
                <p className="mt-1 whitespace-pre-line rounded-lg bg-stone-50 p-3 text-stone-700">{decodificarSanitizado(modalDetalle.descripcion)}</p>
              </div>
            )}

            {solicitudDetalle(modalDetalle)}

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

            {modalDetalle.respuesta_admin && (
              <div className="border-l-2 border-stone-300 pl-3">
                <p className="text-xs font-medium text-stone-500">Mensaje para el cliente</p>
                <p className="mt-0.5 whitespace-pre-line text-stone-700">{decodificarSanitizado(modalDetalle.respuesta_admin)}</p>
              </div>
            )}

            {modalDetalle.estado === 'rechazado' && modalDetalle.justificacion_rechazo && (
              <div className="border-l-2 border-red-300 pl-3">
                <p className="text-xs font-medium text-red-700">Justificación del rechazo</p>
                <p className="mt-0.5 whitespace-pre-line text-stone-700">{decodificarSanitizado(modalDetalle.justificacion_rechazo)}</p>
              </div>
            )}

            {!decide && modalDetalle.estado === 'en_revision' && (
              <p className="text-stone-500">Gerencia decide si se aprueba o se rechaza.</p>
            )}
          </div>
        </Dialogo>
      )}

      {toast && (
        <Aviso
          key={toast.id}
          flotante
          tono={toast.tono}
          autoCerrarMs={toast.tono === 'error' ? 6000 : 3500}
          alCerrar={() => setToast(null)}
        >
          {toast.mensaje}
        </Aviso>
      )}
    </div>
  );
};

export default GestionReembolsos;
