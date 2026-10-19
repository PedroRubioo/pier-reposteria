import { useEffect, useId, useRef, useState } from 'react';
import type { Ref } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { mensajeError, pedirApi } from '../api/http';
import type { Notificacion, RespuestaNotificaciones } from '../api/tipos';
import { useRecurso } from '../api/useRecurso';
import { useAvisos } from '../componentes/Avisos';
import { EncabezadoPagina } from '../componentes/EncabezadoPagina';
import { Esqueleto } from '../componentes/Esqueleto';
import { EstadoError } from '../componentes/EstadoError';
import { EstadoVacio } from '../componentes/EstadoVacio';
import { Segmentado } from '../componentes/Segmentado';
import { CONTENEDOR } from '../layout/contenedor';
import { Aparecer } from '../movimiento/Aparecer';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { ListaAnimada } from '../movimiento/ListaAnimada';
import { NumeroAnimado } from '../movimiento/NumeroAnimado';
import { PRESIONABLE } from '../movimiento/clases';
import { CURVA, DURACION, RESORTE, retrasoEscalon } from '../movimiento/tokens';
import { destinoNotificacion, iconoNotificacion } from '../utilidades/notificaciones';
import { diaRelativo, hora, legible } from '../utilidades/texto';

// Notificaciones (Diseno_Panel_Cliente.md §4.7). Las 50 más recientes, cada
// 20 s, agrupadas por día. Cada renglón es un botón: se marca leída y lleva
// a su destino (Mis pedidos, Reembolsos, Quejas…). Al marcar, la campana del
// encabezado se entera con el evento 'pier:notificaciones-actualizadas'.
// Un error de carga ya no se ve como «No tienes notificaciones».

const EVENTO_NOTIFICACIONES = 'pier:notificaciones-actualizadas';
const REFRESCO_MS = 20_000;
const EXITO_MS = 1600;
/** Lo que dura la cascada de «Marcar todas» (8 escalones de 0.04 s + el resorte) */
const CASCADA_MS = 700;

type Filtro = 'todas' | 'sin_leer';

const avisarCampana = () => window.dispatchEvent(new Event(EVENTO_NOTIFICACIONES));

const cargarNotificaciones = (signal: AbortSignal) => pedirApi<RespuestaNotificaciones>('/api/notificaciones', { signal });

interface Grupo {
  dia: string;
  notificaciones: Notificacion[];
}

/** Agrupa por día en hora de Huejutla («Hoy», «Ayer», «15 de octubre»), ya en orden del más nuevo */
function agruparPorDia(notificaciones: Notificacion[]): Grupo[] {
  const grupos: Grupo[] = [];
  for (const notificacion of notificaciones) {
    const dia = diaRelativo(notificacion.created_at);
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.dia === dia) ultimo.notificaciones.push(notificacion);
    else grupos.push({ dia, notificaciones: [notificacion] });
  }
  return grupos;
}

export default function Notificaciones() {
  const navigate = useNavigate();
  const { avisar } = useAvisos();
  const { datos, error, cargando, recargar, actualizar } = useRecurso(cargarNotificaciones, [], { refrescoMs: REFRESCO_MS });

  const [filtro, setFiltro] = useState<Filtro>('todas');
  /** Las que se marcaron estando en «Sin leer»: se quedan a la vista hasta cambiar de filtro */
  const [leidasAqui, setLeidasAqui] = useState<ReadonlySet<number>>(() => new Set());
  const [cascada, setCascada] = useState(false);
  const [marcando, setMarcando] = useState(false);
  const [listo, setListo] = useState(false);
  /** Ids de la primera carga: las que lleguen después entran desde arriba */
  const [iniciales, setIniciales] = useState<ReadonlySet<number> | null>(null);
  const temporizadores = useRef<number[]>([]);

  if (datos && iniciales === null) setIniciales(new Set(datos.notificaciones.map((n) => n.id)));

  useEffect(() => {
    const pendientes = temporizadores.current;
    return () => pendientes.forEach((id) => window.clearTimeout(id));
  }, []);

  const esperar = (ms: number, accion: () => void) => {
    temporizadores.current.push(window.setTimeout(accion, ms));
  };

  const marcarLeida = (notificacion: Notificacion) => {
    if (notificacion.leida) return;
    if (filtro === 'sin_leer') setLeidasAqui((previas) => new Set(previas).add(notificacion.id));
    actualizar((d) => ({
      ...d,
      notificaciones: d.notificaciones.map((n) => (n.id === notificacion.id ? { ...n, leida: true } : n)),
      no_leidas: Math.max(0, d.no_leidas - 1),
    }));
    pedirApi(`/api/notificaciones/${notificacion.id}/leer`, { metodo: 'PUT' })
      .then(avisarCampana)
      .catch((e: unknown) => {
        avisar(mensajeError(e), 'error');
        recargar();
      });
  };

  const elegir = (notificacion: Notificacion) => {
    const destino = destinoNotificacion(notificacion);
    marcarLeida(notificacion);
    if (destino) navigate(destino);
  };

  const marcarTodas = async () => {
    if (!datos || datos.no_leidas === 0 || marcando) return;
    setMarcando(true);
    if (filtro === 'sin_leer') {
      const sinLeer = datos.notificaciones.filter((n) => !n.leida).map((n) => n.id);
      setLeidasAqui((previas) => new Set([...previas, ...sinLeer]));
    }
    // Los primeros 8 puntos visibles se apagan en cascada; el resto, de golpe
    setCascada(true);
    actualizar((d) => ({ ...d, notificaciones: d.notificaciones.map((n) => (n.leida ? n : { ...n, leida: true })), no_leidas: 0 }));
    try {
      await pedirApi('/api/notificaciones/leer-todas', { metodo: 'PUT' });
      avisarCampana();
      setListo(true);
      esperar(EXITO_MS, () => setListo(false));
    } catch (e) {
      avisar(mensajeError(e), 'error');
      recargar();
    } finally {
      setMarcando(false);
      esperar(CASCADA_MS, () => setCascada(false));
    }
  };

  const cambiarFiltro = (valor: string) => {
    if (valor !== 'todas' && valor !== 'sin_leer') return;
    setFiltro(valor);
    setLeidasAqui(new Set());
  };

  const noLeidas = datos?.no_leidas ?? 0;
  const lista = datos?.notificaciones ?? [];
  const visibles = filtro === 'todas' ? lista : lista.filter((n) => !n.leida || leidasAqui.has(n.id));
  const grupos = agruparPorDia(visibles);
  /** Posición de cada renglón entre los visibles: escalona y ordena la cascada */
  const posicion = new Map(visibles.map((n, i) => [n.id, i]));

  const detalle = !datos ? (
    cargando ? <Esqueleto className="h-5 w-64 max-w-full rounded-md" /> : undefined
  ) : lista.length === 0 ? (
    'Se guardan las 50 más recientes'
  ) : (
    <span>
      {noLeidas > 0 ? (
        <>
          <NumeroAnimado valor={noLeidas} /> sin leer
        </>
      ) : (
        'Leíste todo'
      )}{' '}
      · se guardan las 50 más recientes
    </span>
  );

  return (
    <div className={`${CONTENEDOR} py-6 sm:py-8`}>
      <div className="mx-auto max-w-3xl">
        <EncabezadoPagina
          titulo="Notificaciones"
          detalle={detalle}
          acciones={
            datos && lista.length > 0 ? (
              <BotonMovimiento
                variante="secundario"
                onClick={() => void marcarTodas()}
                disabled={noLeidas === 0 && !listo}
                cargando={marcando}
                exito={listo}
                textoExito="Listo"
              >
                Marcar todas como leídas
              </BotonMovimiento>
            ) : undefined
          }
        />

        {!datos ? (
          cargando ? (
            <EsqueletoNotificaciones />
          ) : (
            <EstadoError
              titulo="No pudimos cargar tus notificaciones"
              mensaje={error ?? 'Revisa tu conexión y vuelve a intentarlo.'}
              onReintentar={recargar}
            />
          )
        ) : lista.length === 0 ? (
          <EstadoVacio
            titulo="No tienes notificaciones"
            texto="Aquí te avisamos cuando tu pedido avance y cuando respondamos tus reembolsos y quejas."
          />
        ) : (
          <>
            <div className="mb-5">
              <Segmentado
                etiqueta="Filtrar notificaciones"
                valor={filtro}
                onCambio={cambiarFiltro}
                opciones={[
                  { valor: 'todas', texto: 'Todas' },
                  { valor: 'sin_leer', texto: 'Sin leer', contador: noLeidas },
                ]}
              />
            </div>

            {visibles.length === 0 ? (
              <EstadoVacio
                titulo={noLeidas > 0 ? 'Entre las 50 más recientes no hay ninguna sin leer' : 'Leíste todo'}
                accion={{ texto: 'Ver todas', alPulsar: () => cambiarFiltro('todas') }}
              />
            ) : (
              <div className="space-y-6">
                {grupos.map((grupo) => (
                  <GrupoDia
                    key={grupo.dia}
                    grupo={grupo}
                    posicion={posicion}
                    iniciales={iniciales}
                    cascada={cascada}
                    onElegir={elegir}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

interface PropsGrupo {
  grupo: Grupo;
  posicion: Map<number, number>;
  iniciales: ReadonlySet<number> | null;
  cascada: boolean;
  onElegir: (notificacion: Notificacion) => void;
}

function GrupoDia({ grupo, posicion, iniciales, cascada, onElegir }: PropsGrupo) {
  const idTitulo = useId();
  return (
    <Aparecer como="section" aria-labelledby={idTitulo}>
      <h2 id={idTitulo} className="mb-2 text-[13px] font-semibold text-gray-600">
        {grupo.dia}
      </h2>
      <ListaAnimada como="ul" className="space-y-2">
        {grupo.notificaciones.map((notificacion) => {
          const indice = posicion.get(notificacion.id) ?? 0;
          return (
            <Renglon
              key={notificacion.id}
              notificacion={notificacion}
              indice={indice}
              nueva={iniciales !== null && !iniciales.has(notificacion.id)}
              retrasoApagado={cascada ? retrasoEscalon(indice) : 0}
              onElegir={onElegir}
            />
          );
        })}
      </ListaAnimada>
    </Aparecer>
  );
}

interface PropsRenglon {
  notificacion: Notificacion;
  indice: number;
  /** Llegó con un refresco: entra desde arriba */
  nueva: boolean;
  /** Retraso del punto y del fondo al marcarla (cascada de «Marcar todas») */
  retrasoApagado: number;
  onElegir: (notificacion: Notificacion) => void;
  ref?: Ref<HTMLLIElement>;
}

function Renglon({ notificacion, indice, nueva, retrasoApagado, onElegir, ref }: PropsRenglon) {
  const Icono = iconoNotificacion(notificacion.tipo);
  const leida = notificacion.leida;
  const destino = destinoNotificacion(notificacion);
  const tocable = Boolean(destino) || !leida;
  const titulo = legible(notificacion.titulo);
  const mensaje = legible(notificacion.mensaje);

  const contenido = (
    <>
      {/* Fondo de no leída: se aclara (solo opacidad) al marcarla */}
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-pier-dorado-claro/40"
        initial={false}
        animate={{ opacity: leida ? 0 : 1 }}
        transition={{ duration: DURACION.media, ease: CURVA.estandar, delay: retrasoApagado }}
      />
      <Icono
        size={16}
        aria-hidden="true"
        className={`relative mt-1 shrink-0 ${notificacion.tipo === 'alerta' ? 'text-red-700' : 'text-gray-500'}`}
      />
      <span className="relative min-w-0 flex-1">
        <span className="flex items-start justify-between gap-3">
          <span className={`min-w-0 break-words text-[15px] ${leida ? 'font-medium text-gray-800' : 'font-semibold text-gray-900'}`}>
            {titulo}
          </span>
          <span className="shrink-0 pt-0.5 text-[13px] tabular-nums text-gray-500">{hora(notificacion.created_at)}</span>
        </span>
        <span className="mt-1 block whitespace-pre-line break-words text-[14px] text-gray-700">{mensaje}</span>
      </span>
      <span aria-hidden="true" className="relative mt-2 flex h-2.5 w-2.5 shrink-0 items-center justify-center">
        <motion.span
          className="h-2.5 w-2.5 rounded-full bg-pier-verde"
          initial={false}
          animate={{ scale: leida ? 0 : 1, opacity: leida ? 0 : 1 }}
          transition={{ ...RESORTE.ui, delay: retrasoApagado }}
        />
      </span>
      {!leida && <span className="sr-only">Sin leer.</span>}
    </>
  );

  const clases = 'relative flex w-full gap-3 overflow-hidden rounded-2xl bg-white p-4 text-left shadow-sm ring-1 ring-black/5';

  return (
    <motion.li
      ref={ref}
      initial={nueva ? { opacity: 0, y: -8 } : { opacity: 0, y: 10 }}
      animate={{
        opacity: 1,
        y: 0,
        transition: { duration: DURACION.media, ease: CURVA.entrada, delay: nueva ? 0 : retrasoEscalon(indice) },
      }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: DURACION.corta, ease: CURVA.salida } }}
    >
      {tocable ? (
        <button
          type="button"
          onClick={() => onElegir(notificacion)}
          className={`${clases} [@media(hover:hover)]:hover:shadow-md ${PRESIONABLE}`}
        >
          {contenido}
        </button>
      ) : (
        <div className={clases}>{contenido}</div>
      )}
    </motion.li>
  );
}

/** Silueta mientras llegan: filtros y renglones del mismo alto */
function EsqueletoNotificaciones() {
  return (
    <div aria-busy="true">
      <span className="sr-only">Cargando tus notificaciones…</span>
      <Esqueleto className="mb-5 h-11 w-52 rounded-xl" />
      <Esqueleto className="mb-2 h-4 w-16 rounded-md" />
      <div className="space-y-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            <Esqueleto className="mt-1 h-4 w-4 shrink-0 rounded" />
            <div className="min-w-0 flex-1 space-y-2">
              <Esqueleto className="h-4 w-1/2 rounded-md" />
              <Esqueleto className="h-3.5 w-5/6 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
