import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Cake,
  CircleAlert,
  ClipboardCheck,
  History,
  Images,
  Package,
  Palette,
  Phone,
  RefreshCw,
  SearchX,
  StickyNote,
  UserRound,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { ErrorComandas, pedir } from './api';
import type {
  AreaProduccion,
  Confirmacion,
  EstadoComanda,
  ItemComanda,
  ItemPastel,
  ItemProducto,
  RespuestaConfirmar,
  RespuestaDetalle,
  RespuestaSimple,
} from './tipos';
import { areaDeRol, esCaptura, tieneMontos, useBaseComandas } from './utilidades';
import AccionesComanda from './componentes/AccionesComanda';
import AvisoEstado from './componentes/AvisoEstado';
import BarraEnterado from './componentes/BarraEnterado';
import CabeceraDetalle from './componentes/CabeceraDetalle';
import CajaCambios from './componentes/CajaCambios';
import { EsqueletoDetalle } from './componentes/Esqueletos';
import EstadoActualizacion from './componentes/EstadoActualizacion';
import EstadoVacio from './componentes/EstadoVacio';
import FirmasDetalle from './componentes/FirmasDetalle';
import GaleriaImagenes from './componentes/GaleriaImagenes';
import HistorialComanda from './componentes/HistorialComanda';
import ListaProductos from './componentes/ListaProductos';
import ModalCancelar from './componentes/ModalCancelar';
import ModalEnterado from './componentes/ModalEnterado';
import ModalEntregar from './componentes/ModalEntregar';
import RegionAvisos from './componentes/RegionAvisos';
import ResumenCobro from './componentes/ResumenCobro';
import SeccionDetalle from './componentes/SeccionDetalle';
import TarjetaPastel from './componentes/TarjetaPastel';
import VisorImagenes from './componentes/VisorImagenes';
import { useAvisos } from './componentes/useAvisos';
import {
  BOTON_PRIMARIO,
  BOTON_SECUNDARIO,
  cambiosDesdeVersion,
  cambiosVisibles,
  enlaceTelefono,
  esAborto,
  hayAcciones,
  leerEstadoNavegacion,
  telefonoLegible,
  textoError,
} from './componentes/presentacion';

// Detalle de una comanda para todos los roles del módulo. Las acciones las
// decide el backend (permisos); la página solo las muestra.
//  - Producción: botón Enterado del color de su área, ligado a la versión
//    que tiene en pantalla. Si la comanda cambió, primero ve qué cambió.
//  - Captura: editar, imprimir, marcar entregada y cancelar.
// El dinero se ve solo con rol de captura Y si los montos llegaron: a hornos
// y decoración el servidor se los manda en null.

type ModalAbierto =
  | { tipo: 'enterado'; area: AreaProduccion; version: number }
  | { tipo: 'entregar' }
  | { tipo: 'cancelar' };

interface CambioEnVivo {
  desde: number;
  hasta: number;
}

const INTERVALO_REFRESCO = 30000;

const esPastel = (item: ItemComanda): item is ItemPastel => item.tipo === 'pastel';
const esProducto = (item: ItemComanda): item is ItemProducto => item.tipo === 'producto';

/**
 * Refleja al instante el Enterado recién registrado, con la confirmación que
 * devolvió el servidor: el botón desaparece sin esperar a la recarga.
 */
const conFirmaRegistrada = (datos: RespuestaDetalle, conf: Confirmacion): RespuestaDetalle => ({
  ...datos,
  permisos: { ...datos.permisos, confirmar: null },
  comanda: {
    ...datos.comanda,
    firmas: {
      ...datos.comanda.firmas,
      [conf.area]: { vigente: true, version: conf.version, usuario_nombre: conf.usuario_nombre, fecha: conf.created_at },
    },
    confirmaciones: [conf, ...datos.comanda.confirmaciones],
    cambios_pendientes: null,
  },
});

const EnlaceVolver = ({ destino }: { destino: string }) => (
  <Link
    to={destino}
    className="-ml-2 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 text-sm font-semibold text-stone-600 transition-colors hover:bg-white hover:text-stone-800 presionable"
  >
    <ArrowLeft size={18} aria-hidden="true" /> Agenda de comandas
  </Link>
);

const VistaDetalle = () => {
  const { id } = useParams();
  const idComanda = Number(id);
  const idValido = Number.isInteger(idComanda) && idComanda > 0;
  const base = useBaseComandas();
  const { user } = useAuth();
  const miArea = areaDeRol(user?.rol);
  const location = useLocation();
  const navigate = useNavigate();
  const { aviso, mostrar, cerrar: cerrarAviso } = useAvisos();
  const [navegacion] = useState(() => leerEstadoNavegacion(location.state));

  const [datos, setDatos] = useState<RespuestaDetalle | null>(null);
  const [errorCarga, setErrorCarga] = useState<{ mensaje: string; noExiste: boolean } | null>(null);
  const [errorRecarga, setErrorRecarga] = useState<string | null>(null);
  const [actualizado, setActualizado] = useState<string | null>(null);
  const [recargando, setRecargando] = useState(false);
  const [modal, setModal] = useState<ModalAbierto | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [errorModal, setErrorModal] = useState<string | null>(null);
  const [visor, setVisor] = useState<number | null>(null);
  const [cambioEnVivo, setCambioEnVivo] = useState<CambioEnVivo | null>(null);
  const [destello, setDestello] = useState(0);

  const controlador = useRef<AbortController | null>(null);
  const secuencia = useRef(0);
  const enVuelo = useRef(false);
  const versionVista = useRef<number | null>(null);
  const estadoVisto = useRef<EstadoComanda | null>(null);
  const avisoNavegacionPendiente = useRef(true);
  const cajaCambios = useRef<HTMLDivElement>(null);

  const destinoVolver =
    navegacion.volverA && navegacion.volverA.startsWith(`${base}/comandas`) ? navegacion.volverA : `${base}/comandas`;

  /**
   * Trae la comanda. `silencioso`: sin esqueletos (refresco o tras una
   * acción). `avisarCambios`: avisar si alguien más la cambió mientras se veía.
   */
  const cargar = useCallback(
    async (silencioso: boolean, avisarCambios = true): Promise<RespuestaDetalle | null> => {
      if (!idValido) return null;
      controlador.current?.abort();
      const ctrl = new AbortController();
      controlador.current = ctrl;
      const turno = ++secuencia.current;
      enVuelo.current = true;
      if (silencioso) setRecargando(true);
      else setErrorCarga(null);

      try {
        const respuesta = await pedir<RespuestaDetalle>(`/${idComanda}`, { signal: ctrl.signal });
        if (turno !== secuencia.current) return null;
        const { comanda } = respuesta;
        const versionAnterior = versionVista.current;
        const estadoAnterior = estadoVisto.current;
        versionVista.current = comanda.version;
        estadoVisto.current = comanda.estado;

        if (versionAnterior !== null && comanda.version > versionAnterior) {
          setCambioEnVivo((previo) => ({ desde: previo?.desde ?? versionAnterior, hasta: comanda.version }));
          if (avisarCambios) {
            mostrar(`La comanda se actualizó a la versión ${comanda.version}. Revisa qué cambió.`, 'info');
          }
        } else if (avisarCambios && estadoAnterior === 'activa' && comanda.estado !== 'activa') {
          mostrar(
            comanda.estado === 'cancelada' ? 'Esta comanda se acaba de cancelar.' : 'Esta comanda se acaba de entregar.',
            'info',
          );
        }

        setDatos(respuesta);
        setErrorCarga(null);
        setErrorRecarga(null);
        setActualizado(new Date().toISOString());
        return respuesta;
      } catch (error) {
        if (esAborto(error) || turno !== secuencia.current) return null;
        const mensaje = textoError(error);
        if (silencioso && versionVista.current !== null) {
          setErrorRecarga(mensaje);
        } else {
          setErrorCarga({ mensaje, noExiste: error instanceof ErrorComandas && error.status === 404 });
        }
        return null;
      } finally {
        if (turno === secuencia.current) {
          enVuelo.current = false;
          setRecargando(false);
        }
      }
    },
    [idComanda, idValido, mostrar],
  );

  useEffect(() => {
    void cargar(false);
  }, [cargar]);

  useEffect(() => () => controlador.current?.abort(), []);

  // Sin refrescos mientras hay un modal, una acción o el visor abiertos:
  // nada debe cambiar debajo de lo que la persona está confirmando
  const ocupado = modal !== null || procesando || visor !== null;
  useAutoRefresh(() => {
    if (!ocupado && !enVuelo.current) void cargar(true);
  }, INTERVALO_REFRESCO);

  // Avisos que deja el formulario al guardar (advertencias del backend)
  useEffect(() => {
    if (!avisoNavegacionPendiente.current) return;
    avisoNavegacionPendiente.current = false;
    const { mensaje, advertencias, volverA } = navegacion;
    if (!mensaje && advertencias.length === 0) return;
    mostrar(mensaje ?? 'Revisa estos avisos', advertencias.length > 0 ? 'info' : 'exito', advertencias);
    // Que no vuelva a salir al recargar la página
    navigate(`${location.pathname}${location.search}`, { replace: true, state: volverA ? { volverA } : null });
  }, [navegacion, mostrar, navigate, location.pathname, location.search]);

  // Tras un 409 por versión: llevar la vista (y el foco) al recuadro de cambios
  useEffect(() => {
    if (destello === 0) return;
    const caja = cajaCambios.current;
    if (!caja) return;
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    caja.focus({ preventScroll: true });
    caja.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'start' });
  }, [destello]);

  const comanda = datos?.comanda ?? null;
  // Rol de captura y, ya cargada, que el servidor haya mandado los montos: con
  // una sesión vieja (rol cambiado a producción) la página sigue al servidor
  const verDinero = esCaptura(user?.rol) && (comanda === null || tieneMontos(comanda));
  const items = useMemo(() => (comanda ? [...comanda.items].sort((a, b) => a.orden - b.orden) : []), [comanda]);
  const imagenes = useMemo(
    () => (comanda ? [...comanda.imagenes].sort((a, b) => a.orden - b.orden) : []),
    [comanda],
  );
  const cambiosVivos = useMemo(
    () =>
      comanda && cambioEnVivo
        ? cambiosVisibles(cambiosDesdeVersion(comanda.historial, cambioEnVivo.desde), verDinero)
        : [],
    [comanda, cambioEnVivo, verDinero],
  );
  const cambiosRefirma = useMemo(
    () => cambiosVisibles(comanda?.cambios_pendientes ?? [], verDinero),
    [comanda, verDinero],
  );

  const cerrarModal = useCallback(() => {
    setModal(null);
    setErrorModal(null);
  }, []);
  const cerrarVisor = useCallback(() => setVisor(null), []);

  const confirmarEnterado = async () => {
    if (modal?.tipo !== 'enterado') return;
    const { version } = modal;
    setProcesando(true);
    setErrorModal(null);
    try {
      const respuesta = await pedir<RespuestaConfirmar>(`/${idComanda}/confirmar`, {
        metodo: 'POST',
        cuerpo: { version },
      });
      cerrarModal();
      setCambioEnVivo(null);
      const confirmacion = respuesta.confirmacion;
      setDatos((previo) =>
        previo && confirmacion && previo.comanda.version === confirmacion.version
          ? conFirmaRegistrada(previo, confirmacion)
          : previo,
      );
      mostrar(respuesta.message || 'Enterado registrado', 'exito');
      await cargar(true, false);
    } catch (error) {
      if (error instanceof ErrorComandas && error.status === 409) {
        cerrarModal();
        const nueva = await cargar(true, false);
        if (error.codigo === 'VERSION_DESACTUALIZADA') {
          // Cambió mientras la leía: recargar y mostrar exactamente qué cambió
          const versionActual = typeof error.datos.version_actual === 'number' ? error.datos.version_actual : version;
          const hasta = nueva?.comanda.version ?? versionActual;
          if (hasta > version) {
            setCambioEnVivo((previo) => ({ desde: Math.min(previo?.desde ?? version, version), hasta }));
          }
          setDestello((n) => n + 1);
        }
        // YA_CONFIRMADA trae el nombre de quien confirmó
        mostrar(error.message, 'info');
        return;
      }
      if (error instanceof ErrorComandas && error.status >= 400 && error.status < 500) {
        cerrarModal();
        mostrar(textoError(error), 'error');
        void cargar(true, false);
        return;
      }
      setErrorModal(textoError(error));
    } finally {
      setProcesando(false);
    }
  };

  const entregar = async (saldoCobrado: number) => {
    setProcesando(true);
    setErrorModal(null);
    try {
      const respuesta = await pedir<RespuestaSimple>(`/${idComanda}/entregar`, {
        metodo: 'PUT',
        cuerpo: { saldo_cobrado: saldoCobrado },
      });
      cerrarModal();
      const advertencias = respuesta.advertencias ?? [];
      mostrar(respuesta.message || 'Comanda entregada', advertencias.length > 0 ? 'info' : 'exito', advertencias);
      await cargar(true, false);
    } catch (error) {
      setErrorModal(textoError(error));
      // Si la comanda cambió de estado por otro lado, que la página lo refleje
      if (error instanceof ErrorComandas && error.status >= 400 && error.status < 500) void cargar(true, false);
    } finally {
      setProcesando(false);
    }
  };

  const cancelar = async (motivo: string) => {
    setProcesando(true);
    setErrorModal(null);
    try {
      const respuesta = await pedir<RespuestaSimple>(`/${idComanda}/cancelar`, {
        metodo: 'PUT',
        cuerpo: { motivo },
      });
      cerrarModal();
      mostrar(respuesta.message || 'Comanda cancelada', 'exito');
      await cargar(true, false);
    } catch (error) {
      setErrorModal(textoError(error));
      if (error instanceof ErrorComandas && error.status >= 400 && error.status < 500) void cargar(true, false);
    } finally {
      setProcesando(false);
    }
  };

  const imprimir = () => {
    window.open(`/comandas/${idComanda}/imprimir`, '_blank');
  };

  // Misma estructura en todos los estados de la página: la región de avisos
  // no se vuelve a crear al pasar de "cargando" a "lista" y el lector de
  // pantalla anuncia los avisos que llegan mientras carga
  const envolver = (contenido: ReactNode) => (
    <>
      <div className="space-y-6">{contenido}</div>
      <RegionAvisos aviso={aviso} onCerrar={cerrarAviso} elevado={Boolean(datos?.permisos.confirmar)} />
    </>
  );

  if (!idValido || errorCarga?.noExiste) {
    return envolver(
      <>
        <EnlaceVolver destino={destinoVolver} />
        <EstadoVacio
          icono={SearchX}
          titulo="No encontramos esta comanda"
          texto="Puede que el enlace esté incompleto o que el folio no exista. Búscala desde la agenda."
          accion={
            <Link to={destinoVolver} className={BOTON_PRIMARIO}>
              Ir a la agenda
            </Link>
          }
        />
      </>,
    );
  }

  if (!comanda || !datos) {
    return envolver(
      <>
        <EnlaceVolver destino={destinoVolver} />
        {errorCarga ? (
          <EstadoVacio
            icono={CircleAlert}
            tono="error"
            titulo="No pudimos abrir la comanda"
            texto={errorCarga.mensaje}
            accion={
              <button type="button" onClick={() => void cargar(false)} className={BOTON_SECUNDARIO}>
                <RefreshCw size={16} aria-hidden="true" /> Reintentar
              </button>
            }
          />
        ) : (
          <EsqueletoDetalle conCobro={verDinero} />
        )}
      </>,
    );
  }

  const { permisos } = datos;
  const areaConfirmar = permisos.confirmar;
  const firmaPorConfirmar = areaConfirmar ? comanda.firmas[areaConfirmar] : null;
  const versionConfirmada = firmaPorConfirmar?.version ?? null;
  const pasteles = items.filter(esPastel);
  const productos = items.filter(esProducto);
  const coloresMesa: Array<[string, string | null]> = [
    ['Capacillos', comanda.mesa_color_capacillos],
    ['Betún', comanda.mesa_color_betun],
    ['Grageas', comanda.mesa_color_grageas],
  ];
  const hayMesa = coloresMesa.some(([, valor]) => Boolean(valor));
  const imagenVisor = visor !== null && imagenes[visor] ? visor : null;
  // Lo que se confirma además de la comanda: en re-firma, los cambios desde la
  // última versión de su área; si no, lo que cambió mientras la tenía abierta
  const cambiosPorConfirmar = versionConfirmada !== null ? cambiosRefirma : cambioEnVivo ? cambiosVivos : null;

  return envolver(
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <EnlaceVolver destino={destinoVolver} />
        <EstadoActualizacion
          actualizado={actualizado}
          error={errorRecarga}
          recargando={recargando}
          onRecargar={() => void cargar(true)}
        />
      </div>

      <CabeceraDetalle
        comanda={comanda}
        acciones={
          hayAcciones(permisos) ? (
            <AccionesComanda
              permisos={permisos}
              enlaceEditar={`${base}/comandas/${comanda.id}/editar`}
              deshabilitado={procesando}
              onImprimir={imprimir}
              onEntregar={() => setModal({ tipo: 'entregar' })}
              onCancelar={() => setModal({ tipo: 'cancelar' })}
            />
          ) : undefined
        }
      />

      <AvisoEstado comanda={comanda} areaPropia={miArea} verDinero={verDinero} />

      {/* Re-firma: qué cambió desde que su área confirmó. Si no, cambios vistos en vivo */}
      {(versionConfirmada !== null || cambioEnVivo) && (
        <div ref={cajaCambios} tabIndex={-1} className="scroll-mt-24 rounded-2xl focus:outline-none">
          {versionConfirmada !== null ? (
            <CajaCambios
              key={destello}
              titulo="Qué cambió desde tu última confirmación"
              texto={`Tu área confirmó la versión ${versionConfirmada}; ahora va en la versión ${comanda.version}. Revisa los cambios antes de volver a confirmar.`}
              cambios={cambiosRefirma}
            />
          ) : (
            cambioEnVivo && (
              <CajaCambios
                key={destello}
                titulo="Esta comanda cambió mientras la veías"
                texto={`Pasó de la versión ${cambioEnVivo.desde} a la ${cambioEnVivo.hasta}. Estos son los cambios:`}
                cambios={cambiosVivos}
                onCerrar={() => setCambioEnVivo(null)}
              />
            )
          )}
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 space-y-6 xl:col-span-2">
          {pasteles.length > 0 && (
            <SeccionDetalle titulo={pasteles.length === 1 ? 'Pastel' : `Pasteles (${pasteles.length})`} icono={Cake}>
              <div className="space-y-4">
                {pasteles.map((pastel, i) => (
                  <TarjetaPastel key={pastel.id} pastel={pastel} numero={i + 1} verDinero={verDinero} />
                ))}
              </div>
            </SeccionDetalle>
          )}

          {productos.length > 0 && (
            <SeccionDetalle titulo={pasteles.length > 0 ? 'Otros productos' : 'Productos'} icono={Package}>
              <ListaProductos productos={productos} verDinero={verDinero} />
            </SeccionDetalle>
          )}

          {hayMesa && (
            <SeccionDetalle titulo="Mesa de postres" icono={Palette}>
              <dl className="grid gap-3 sm:grid-cols-3">
                {coloresMesa.map(([etiqueta, valor]) => (
                  <div key={etiqueta} className="min-w-0 rounded-xl bg-stone-50 px-3 py-2.5 ring-1 ring-inset ring-stone-100">
                    <dt className="text-xs text-stone-500">{etiqueta}</dt>
                    <dd className={valor ? 'font-semibold text-stone-800 [overflow-wrap:anywhere]' : 'text-stone-400'}>
                      {valor ?? 'Sin especificar'}
                    </dd>
                  </div>
                ))}
              </dl>
            </SeccionDetalle>
          )}

          {comanda.notas && (
            <SeccionDetalle titulo="Notas" icono={StickyNote}>
              <p className="whitespace-pre-wrap text-stone-800 [overflow-wrap:anywhere]">{comanda.notas}</p>
            </SeccionDetalle>
          )}

          {imagenes.length > 0 && (
            <SeccionDetalle titulo={`Imágenes de referencia (${imagenes.length})`} icono={Images}>
              <GaleriaImagenes imagenes={imagenes} onAbrir={setVisor} />
            </SeccionDetalle>
          )}
        </div>

        <div className="min-w-0 space-y-6">
          <SeccionDetalle titulo="Cliente" icono={UserRound}>
            <p className="text-lg font-semibold text-stone-800 [overflow-wrap:anywhere]">{comanda.cliente_nombre}</p>
            <a
              href={enlaceTelefono(comanda.cliente_telefono)}
              className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-stone-50 px-4 py-2 font-semibold text-stone-800 ring-1 ring-inset ring-stone-200 transition-colors hover:bg-stone-100 presionable"
            >
              <Phone size={17} className="text-stone-500" aria-hidden="true" />
              <span className="tabular-nums">{telefonoLegible(comanda.cliente_telefono)}</span>
              <span className="sr-only">(llamar)</span>
            </a>
          </SeccionDetalle>

          {verDinero && tieneMontos(comanda) && (
            <SeccionDetalle titulo="Cobro" icono={Wallet}>
              <ResumenCobro comanda={comanda} />
            </SeccionDetalle>
          )}
        </div>
      </div>

      <SeccionDetalle titulo="Confirmación de producción" icono={ClipboardCheck}>
        <FirmasDetalle comanda={comanda} areaPropia={miArea} />
      </SeccionDetalle>

      <SeccionDetalle titulo="Historial" icono={History}>
        <HistorialComanda historial={comanda.historial} verDinero={verDinero} />
      </SeccionDetalle>

      {areaConfirmar && (
        <BarraEnterado
          area={areaConfirmar}
          version={comanda.version}
          refirma={versionConfirmada !== null}
          deshabilitado={procesando}
          onEnterado={() => setModal({ tipo: 'enterado', area: areaConfirmar, version: comanda.version })}
        />
      )}

      {modal?.tipo === 'enterado' && (
        <ModalEnterado
          folio={comanda.folio}
          version={modal.version}
          area={modal.area}
          cambios={cambiosPorConfirmar}
          procesando={procesando}
          error={errorModal}
          onConfirmar={() => void confirmarEnterado()}
          onCerrar={cerrarModal}
        />
      )}
      {modal?.tipo === 'entregar' && tieneMontos(comanda) && (
        <ModalEntregar
          comanda={comanda}
          procesando={procesando}
          error={errorModal}
          onConfirmar={(saldo) => void entregar(saldo)}
          onCerrar={cerrarModal}
        />
      )}
      {modal?.tipo === 'cancelar' && (
        <ModalCancelar
          folio={comanda.folio}
          procesando={procesando}
          error={errorModal}
          onConfirmar={(motivo) => void cancelar(motivo)}
          onCerrar={cerrarModal}
        />
      )}

      {imagenVisor !== null && (
        <VisorImagenes
          imagenes={imagenes}
          indice={imagenVisor}
          folio={comanda.folio}
          onCambiar={setVisor}
          onCerrar={cerrarVisor}
        />
      )}
    </>,
  );
};

/**
 * Página del detalle. Si la ruta pasa de una comanda a otra sin desmontarse
 * (p. ej. desde un aviso), todo arranca de cero: nada de la anterior (versión
 * vista, modales, visor) se cuela en la nueva.
 */
const DetalleComanda = () => {
  const { id } = useParams();
  return <VistaDetalle key={id ?? ''} />;
};

export default DetalleComanda;
