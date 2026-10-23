import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { usarVistaDesdeCopia } from '../../pwa/estadoPwa';
import Aviso from '../../components/admin/Aviso';
import Boton from '../../components/admin/Boton';
import Dialogo from '../../components/admin/Dialogo';
import { ErrorContenido, esCancelacion, mensajeErrorContenido, obtenerContenido, publicarContenido } from '../../sitio/api';
import {
  BLOQUES, esIdBloque, esIdPagina, esIdSeccion, normalizarBloque, paginaDeRuta, PAGINAS_EDITOR, SECCIONES, seccionDeBloque,
  valorBase,
} from '../../sitio/catalogo';
import type { ContenidoSitio, IdBloque, IdSeccion, Seccion } from '../../sitio/catalogo';
import type { IdPagina } from '../../sitio/tipos';
import { enviarAlIframe, leerMensajeAlPadre } from '../../sitio/vistaPrevia';
import BarraEditor from '../componentes/editorSitio/BarraEditor';
import type { MarcaPagina } from '../componentes/editorSitio/BarraEditor';
import VistaPrevia from '../componentes/editorSitio/VistaPrevia';
import type { Dispositivo } from '../componentes/editorSitio/VistaPrevia';
import PanelEditor from '../componentes/editorSitio/PanelEditor';
import PanelTema from '../componentes/editorSitio/PanelTema';
import { temaQueSeVe, useTemaSitio } from '../componentes/editorSitio/temaSitio';
import { useAvisoSalida } from '../componentes/editorSitio/useAvisoSalida';
import {
  agruparErrores, aplicarEnRuta, bloquesCambiados, claveBorrador, guardarBorrador, leerBorradorGuardado, quitarErrores,
  rutaATexto, seccionVisibleEn,
} from '../componentes/editorSitio/borrador';
import type { Borrador, ErroresBloques, Segmento } from '../componentes/editorSitio/borrador';

// Dirección → Editor del sitio (/direccion/sitio, Diseno_Editor_Sitio.md §3.3).
//
// Arriba, las páginas públicas y la vista Computadora/Teléfono; al centro,
// la página REAL en un iframe con ?editor=1; a la derecha, el índice de
// secciones o el formulario de la sección elegida. Cada cambio va al
// borrador, que se manda completo al iframe (se ve al instante) y se guarda
// en localStorage (sobrevive a recargar). "Publicar cambios" manda en UN
// solo PUT /api/contenido todos los bloques que de verdad cambiaron.
//
// "Tema de temporada" abre otro panel en el mismo lugar: lo elegido se ve en
// la vista previa ('pier-editor:tema') y se guarda aparte, con "Aplicar al
// sitio y a la app" (personalizacion.tema_activo y modo_auto).

interface AvisoEditor {
  tono: 'exito' | 'error' | 'info';
  texto: string;
}

/** Panel a la derecha: el índice o formulario de secciones, el tema de temporada o ninguno */
type Lateral = 'secciones' | 'tema' | null;

interface Vista {
  /** Ruta pública cargada en el iframe */
  ruta: string;
  /** Sube en cada elección de página: un iframe nuevo */
  version: number;
}

// Desde este ancho el panel va junto a la vista previa; abajo, encima de ella
const PANEL_AL_LADO = '(min-width: 1280px)';

// Los dos paneles laterales ocupan el mismo lugar
const CLASE_LATERAL =
  'absolute inset-y-0 right-0 z-20 w-full max-w-[26rem] shadow-xl xl:static xl:z-auto xl:w-[26rem] xl:shrink-0 xl:shadow-none';

const lateralPorDefecto = (): Lateral => (window.matchMedia(PANEL_AL_LADO).matches ? 'secciones' : null);

const rutaDePagina = (pagina: IdPagina): string => PAGINAS_EDITOR.find((p) => p.id === pagina)?.ruta ?? '/';

const contarCambios = (n: number): string => (n === 1 ? '1 cambio' : `${n} cambios`);

// Sin conexión lo publicado puede venir de la copia guardada: se puede seguir
// armando el borrador, pero no se publica nada encima de una copia (Diseno_PWA.md §3.4)
const TEXTO_COPIA = 'Estás viendo una copia guardada sin conexión. Recarga la página con conexión para editar.';

const EditorSitio = () => {
  const { user } = useAuth();
  const [parametros, setParametros] = useSearchParams();
  const claveGuardado = claveBorrador(user?.id ?? user?._id);

  const [paginaInicial] = useState<IdPagina>(() => {
    const pedida = parametros.get('pagina');
    return pedida && esIdPagina(pedida) ? pedida : 'inicio';
  });
  const [contenido, setContenido] = useState<ContenidoSitio | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [borrador, setBorrador] = useState<Borrador>(() => leerBorradorGuardado(claveGuardado));
  // Lo publicado en esta visita: el iframe pidió el contenido al abrir y no
  // lo vuelve a pedir, así que se le manda junto con el borrador
  const [publicados, setPublicados] = useState<Borrador>({});
  const [errores, setErrores] = useState<ErroresBloques>({});
  const [vista, setVista] = useState<Vista>(() => ({ ruta: rutaDePagina(paginaInicial), version: 0 }));
  const [vistaLista, setVistaLista] = useState(false);
  const [pagina, setPagina] = useState<IdPagina | null>(paginaInicial);
  const [seccion, setSeccion] = useState<IdSeccion | null>(null);
  const [dispositivo, setDispositivo] = useState<Dispositivo>('computadora');
  const [lateral, setLateral] = useState<Lateral>(lateralPorDefecto);
  const [publicando, setPublicando] = useState(false);
  const [aviso, setAviso] = useState<AvisoEditor | null>(null);
  const [confirmarDescarte, setConfirmarDescarte] = useState(false);
  const temaSitio = useTemaSitio();
  const vistaCopia = usarVistaDesdeCopia();

  const iframe = useRef<HTMLIFrameElement>(null);
  // Sección a la que hay que llevar la vista previa cuando la página nueva avise que está lista
  const irAPendiente = useRef<IdSeccion | null>(null);
  const borradorAvisado = useRef(false);

  // ---------------------------------------------------------------------
  // Lo publicado (con token: con conexión el service worker nunca responde
  // con una copia; sin conexión sí, y entonces Publicar queda bloqueado)
  // ---------------------------------------------------------------------

  const cargar = useCallback((signal?: AbortSignal) => {
    setErrorCarga(null);
    obtenerContenido({ conSesion: true, signal })
      .then((respuesta) => setContenido(respuesta.contenido))
      .catch((error: unknown) => {
        if (!esCancelacion(error)) setErrorCarga(mensajeErrorContenido(error));
      });
  }, []);

  useEffect(() => {
    const control = new AbortController();
    cargar(control.signal);
    return () => control.abort();
  }, [cargar]);

  const cambiados = useMemo(() => (contenido ? bloquesCambiados(borrador, contenido) : []), [borrador, contenido]);
  const conjuntoCambiados = useMemo<ReadonlySet<IdBloque>>(() => new Set(cambiados), [cambiados]);
  const hayCambios = cambiados.length > 0;

  // Borrador que quedó de otra visita: avisarlo una vez
  useEffect(() => {
    if (!contenido || borradorAvisado.current) return;
    borradorAvisado.current = true;
    if (cambiados.length > 0) {
      setAviso({
        tono: 'info',
        texto: `Recuperamos ${contarCambios(cambiados.length)} sin publicar que dejaste en este equipo.`,
      });
    }
  }, [contenido, cambiados]);

  // El borrador se guarda en este equipo con cada cambio
  useEffect(() => {
    guardarBorrador(claveGuardado, borrador);
  }, [claveGuardado, borrador]);

  // Los avisos de éxito e información se van solos; los errores se quedan
  useEffect(() => {
    if (!aviso || aviso.tono === 'error') return;
    const temporizador = window.setTimeout(() => setAviso(null), 6000);
    return () => window.clearTimeout(temporizador);
  }, [aviso]);

  const salida = useAvisoSalida(hayCambios);

  // ---------------------------------------------------------------------
  // Vista previa (protocolo de src/sitio/vistaPrevia.ts)
  // ---------------------------------------------------------------------

  const vistaBorrador = useMemo<Record<string, unknown>>(() => ({ ...publicados, ...borrador }), [publicados, borrador]);

  // Tema en la vista previa: con el panel abierto, lo elegido; si se aplicó
  // en esta visita, lo aplicado (el sitio lo pide cada minuto); si no, null
  // y la página usa el publicado
  let temaVista: string | null = null;
  if (lateral === 'tema' && temaSitio.actual) temaVista = temaQueSeVe(temaSitio.actual);
  else if (temaSitio.aplicadoAqui && temaSitio.guardado) temaVista = temaQueSeVe(temaSitio.guardado);

  const ultimo = useRef({ vistaBorrador, seccion, temaVista });
  useEffect(() => {
    ultimo.current = { vistaBorrador, seccion, temaVista };
  });

  // El borrador se manda COMPLETO en cada cambio (reemplaza al anterior)
  useEffect(() => {
    enviarAlIframe(iframe.current?.contentWindow, { tipo: 'pier-editor:borrador', bloques: vistaBorrador });
  }, [vistaBorrador]);

  useEffect(() => {
    enviarAlIframe(iframe.current?.contentWindow, { tipo: 'pier-editor:resaltar', seccion });
  }, [seccion]);

  useEffect(() => {
    enviarAlIframe(iframe.current?.contentWindow, { tipo: 'pier-editor:tema', tema: temaVista });
  }, [temaVista]);

  useEffect(() => {
    const alMensaje = (evento: MessageEvent) => {
      const destino = iframe.current?.contentWindow;
      const mensaje = leerMensajeAlPadre(evento, destino);
      if (!mensaje) return;
      if (mensaje.tipo === 'pier-editor:lista') {
        // Llega en cada montaje de la página: se le repite todo lo que debe saber
        enviarAlIframe(destino, { tipo: 'pier-editor:borrador', bloques: ultimo.current.vistaBorrador });
        enviarAlIframe(destino, { tipo: 'pier-editor:resaltar', seccion: ultimo.current.seccion });
        enviarAlIframe(destino, { tipo: 'pier-editor:tema', tema: ultimo.current.temaVista });
        if (irAPendiente.current) {
          enviarAlIframe(destino, { tipo: 'pier-editor:ir-a', seccion: irAPendiente.current });
          irAPendiente.current = null;
        }
        setVistaLista(true);
      } else if (mensaje.tipo === 'pier-editor:editar') {
        if (esIdSeccion(mensaje.seccion)) {
          setSeccion(mensaje.seccion);
          setLateral('secciones');
        }
      } else {
        // Se navegó dentro de la vista previa: solo se toma nota (sin recargar)
        setPagina(paginaDeRuta(mensaje.ruta));
      }
    };
    window.addEventListener('message', alMensaje);
    return () => window.removeEventListener('message', alMensaje);
  }, []);

  const irAPagina = useCallback(
    (destino: IdPagina) => {
      setVista((actual) => ({ ruta: rutaDePagina(destino), version: actual.version + 1 }));
      setVistaLista(false);
      setPagina(destino);
      setSeccion((actual) => (actual && seccionVisibleEn(SECCIONES[actual], destino) ? actual : null));
      setParametros({ pagina: destino }, { replace: true });
    },
    [setParametros],
  );

  const elegirPagina = useCallback(
    (destino: IdPagina) => {
      if (destino !== pagina) irAPagina(destino);
    },
    [pagina, irAPagina],
  );

  /** Abre el formulario de una sección y lleva la vista previa a ella (cambiando de página si hace falta) */
  const abrirSeccion = useCallback(
    (id: IdSeccion) => {
      setSeccion(id);
      setLateral('secciones');
      const definicion: Seccion = SECCIONES[id];
      if (seccionVisibleEn(definicion, pagina)) {
        enviarAlIframe(iframe.current?.contentWindow, { tipo: 'pier-editor:ir-a', seccion: id });
      } else if (definicion.pagina) {
        irAPendiente.current = id;
        irAPagina(definicion.pagina);
      }
    },
    [pagina, irAPagina],
  );

  // ---------------------------------------------------------------------
  // Edición
  // ---------------------------------------------------------------------

  const actualizar = useCallback(
    (id: IdBloque, ruta: readonly Segmento[], cambio: (actual: unknown) => unknown, estructura = false) => {
      if (!contenido) return;
      setBorrador((previo) => {
        const siguiente: Borrador = { ...previo };
        siguiente[id] = aplicarEnRuta(previo[id] !== undefined ? previo[id] : valorBase(id, contenido), ruta, cambio);
        return siguiente;
      });
      const rutaTexto = rutaATexto(ruta);
      setErrores((previos) => quitarErrores(previos, id, rutaTexto, estructura));
    },
    [contenido],
  );

  const deshacerSeccion = useCallback((id: IdSeccion) => {
    const bloques: readonly IdBloque[] = SECCIONES[id].bloques;
    setBorrador((previo) => {
      const siguiente: Borrador = { ...previo };
      for (const bloque of bloques) delete siguiente[bloque];
      return siguiente;
    });
    setErrores((previos) => {
      const siguientes: ErroresBloques = { ...previos };
      for (const bloque of bloques) delete siguientes[bloque];
      return siguientes;
    });
  }, []);

  const descartar = () => {
    setConfirmarDescarte(false);
    setBorrador({});
    setErrores({});
    setAviso({ tono: 'info', texto: 'Cambios descartados: la vista previa muestra lo publicado.' });
  };

  // ---------------------------------------------------------------------
  // Publicar: UN solo PUT con todos los bloques cambiados
  // ---------------------------------------------------------------------

  const publicar = async () => {
    if (!contenido || cambiados.length === 0 || publicando || vistaCopia) return;
    const enviados = [...cambiados];
    const bloques: Partial<Record<IdBloque, unknown>> = {};
    for (const id of enviados) bloques[id] = normalizarBloque(id, borrador[id]);
    setPublicando(true);
    setAviso(null);
    try {
      const respuesta = await publicarContenido(bloques);
      const nuevos: Borrador = {};
      for (const id of enviados) nuevos[id] = respuesta.contenido[id] ?? bloques[id];
      setContenido(respuesta.contenido);
      setPublicados((previos) => ({ ...previos, ...nuevos }));
      // Sale del borrador lo publicado; lo que se escribió mientras se publicaba se queda
      setBorrador((actual) => {
        const siguiente: Borrador = { ...actual };
        for (const id of enviados) {
          if (JSON.stringify(normalizarBloque(id, actual[id])) === JSON.stringify(bloques[id])) delete siguiente[id];
        }
        return siguiente;
      });
      setErrores({});
      setAviso({
        tono: 'exito',
        texto: `${respuesta.message}. ${enviados.length === 1 ? 'El cambio ya se ve' : `Los ${enviados.length} cambios ya se ven`} en el sitio.`,
      });
    } catch (error) {
      if (error instanceof ErrorContenido && error.errores.length > 0) {
        setErrores(agruparErrores(error.errores));
        const primero = error.errores.map((e) => e.bloque).find(esIdBloque);
        const seccionConError = primero ? seccionDeBloque(primero) : null;
        if (seccionConError) abrirSeccion(seccionConError);
        const n = error.errores.length;
        setAviso({
          tono: 'error',
          texto: `No se publicó nada: ${n === 1 ? 'hay 1 campo por corregir' : `hay ${n} campos por corregir`} (marcados en rojo).`,
        });
      } else {
        setAviso({ tono: 'error', texto: mensajeErrorContenido(error) });
      }
    } finally {
      setPublicando(false);
    }
  };

  // ---------------------------------------------------------------------
  // Presentación
  // ---------------------------------------------------------------------

  const marcas = useMemo(() => {
    const resultado: Partial<Record<IdPagina, MarcaPagina>> = {};
    for (const id of cambiados) {
      const duena = BLOQUES[id].pagina;
      if (duena) resultado[duena] = 'cambios';
    }
    for (const id of Object.keys(errores)) {
      const duena = esIdBloque(id) ? BLOQUES[id].pagina : null;
      if (duena) resultado[duena] = 'errores';
    }
    return resultado;
  }, [cambiados, errores]);

  let estado = 'Sin cambios';
  if (!contenido) estado = errorCarga ? 'Sin conexión' : 'Cargando…';
  else if (hayCambios) estado = `${contarCambios(cambiados.length)} sin publicar`;

  const nombrePagina = PAGINAS_EDITOR.find((p) => p.id === pagina)?.etiqueta;

  const aplicarTemaSitio = async () => {
    if (vistaCopia) {
      setAviso({ tono: 'error', texto: TEXTO_COPIA });
      return;
    }
    setAviso(null);
    if (await temaSitio.aplicar()) {
      setAviso({ tono: 'exito', texto: 'Tema aplicado al sitio y a la app. El sitio público cambia en menos de un minuto.' });
    }
  };

  return (
    <div className="flex h-[calc(100dvh-7rem)] min-h-[32rem] flex-col gap-3">
      <h1 className="sr-only">Editor del sitio</h1>
      <BarraEditor
        pagina={pagina}
        marcas={marcas}
        alElegirPagina={elegirPagina}
        dispositivo={dispositivo}
        alCambiarDispositivo={setDispositivo}
        estado={estado}
        hayCambios={hayCambios}
        publicando={publicando}
        puedePublicar={contenido !== null && hayCambios && !vistaCopia}
        alDescartar={() => setConfirmarDescarte(true)}
        alPublicar={() => void publicar()}
        panelVisible={lateral === 'secciones'}
        alAlternarPanel={() => setLateral((actual) => (actual === 'secciones' ? null : 'secciones'))}
        temaAbierto={lateral === 'tema'}
        temaPendiente={temaSitio.hayCambios}
        alAlternarTema={() => setLateral((actual) => (actual === 'tema' ? lateralPorDefecto() : 'tema'))}
      />

      {/* Sin lo publicado no hay nada que editar: el panel ya explica el error */}
      {vistaCopia && contenido !== null && <Aviso tono="aviso">{TEXTO_COPIA}</Aviso>}

      <div className="relative flex min-h-0 flex-1 gap-3">
        <div className="relative min-w-0 flex-1">
          <VistaPrevia
            ref={iframe}
            ruta={vista.ruta}
            version={vista.version}
            dispositivo={dispositivo}
            lista={vistaLista}
            titulo={`Vista previa: ${nombrePagina ?? 'página del sitio'}`}
            alCargar={() => setVistaLista(true)}
          />
          {aviso && (
            <div className="absolute inset-x-4 bottom-4 z-30 mx-auto max-w-[34rem]">
              <Aviso tono={aviso.tono} alCerrar={() => setAviso(null)} className="shadow-lg">
                {aviso.texto}
              </Aviso>
            </div>
          )}
        </div>

        {lateral === 'tema' && (
          <PanelTema
            className={CLASE_LATERAL}
            guardado={temaSitio.guardado}
            actual={temaSitio.actual}
            hayCambios={temaSitio.hayCambios}
            cargando={temaSitio.cargando}
            errorCarga={temaSitio.errorCarga}
            aplicando={temaSitio.aplicando}
            errorAplicar={temaSitio.errorAplicar}
            alReintentar={temaSitio.recargar}
            alElegir={temaSitio.elegir}
            alDeshacer={temaSitio.deshacer}
            alAplicar={() => void aplicarTemaSitio()}
            alCerrar={() => setLateral(lateralPorDefecto())}
          />
        )}

        {lateral === 'secciones' && (
          <PanelEditor
            className={CLASE_LATERAL}
            pagina={pagina}
            seccion={seccion}
            contenido={contenido}
            errorCarga={errorCarga}
            borrador={borrador}
            cambiados={conjuntoCambiados}
            errores={errores}
            alReintentar={() => cargar()}
            alAbrirSeccion={abrirSeccion}
            alVolver={() => setSeccion(null)}
            alVerEnPagina={abrirSeccion}
            alOcultar={() => setLateral(null)}
            alActualizar={actualizar}
            alDeshacerSeccion={deshacerSeccion}
          />
        )}
      </div>

      <Dialogo
        abierto={confirmarDescarte}
        alCerrar={() => setConfirmarDescarte(false)}
        titulo={`¿Descartar ${contarCambios(cambiados.length)}?`}
        descripcion="Se borran los cambios sin publicar de todas las páginas. Lo que ya está publicado no cambia."
        tamano="sm"
        pie={
          <>
            <Boton variante="secundario" onClick={() => setConfirmarDescarte(false)}>
              Cancelar
            </Boton>
            <Boton variante="peligro" onClick={descartar}>
              Descartar cambios
            </Boton>
          </>
        }
      />
      <Dialogo
        abierto={salida.destino !== null}
        alCerrar={salida.cancelar}
        titulo={`Tienes ${contarCambios(cambiados.length)} sin publicar`}
        descripcion="Se quedan guardados en este equipo como borrador, pero el sitio no los mostrará hasta que los publiques."
        tamano="sm"
        pie={
          <>
            <Boton variante="secundario" onClick={salida.cancelar}>
              Seguir editando
            </Boton>
            <Boton onClick={salida.confirmar}>Salir sin publicar</Boton>
          </>
        }
      />
    </div>
  );
};

export default EditorSitio;
