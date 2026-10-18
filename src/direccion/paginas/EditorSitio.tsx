import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CircleAlert, CircleCheck, Info, LogOut, Trash2, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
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
import DialogoEditor from '../componentes/editorSitio/DialogoEditor';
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

interface Aviso {
  tono: 'exito' | 'error' | 'info';
  texto: string;
}

interface Vista {
  /** Ruta pública cargada en el iframe */
  ruta: string;
  /** Sube en cada elección de página: un iframe nuevo */
  version: number;
}

// Desde este ancho el panel va junto a la vista previa; abajo, encima de ella
const PANEL_AL_LADO = '(min-width: 1280px)';

const rutaDePagina = (pagina: IdPagina): string => PAGINAS_EDITOR.find((p) => p.id === pagina)?.ruta ?? '/';

const contarCambios = (n: number): string => (n === 1 ? '1 cambio' : `${n} cambios`);

const ESTILO_AVISO: Record<Aviso['tono'], { clase: string; Icono: LucideIcon }> = {
  exito: { clase: 'border-green-200 bg-green-50 text-green-800', Icono: CircleCheck },
  error: { clase: 'border-red-200 bg-red-50 text-red-800', Icono: CircleAlert },
  info: { clase: 'border-blue-200 bg-blue-50 text-blue-900', Icono: Info },
};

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
  const [panelVisible, setPanelVisible] = useState(() => window.matchMedia(PANEL_AL_LADO).matches);
  const [publicando, setPublicando] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [confirmarDescarte, setConfirmarDescarte] = useState(false);

  const iframe = useRef<HTMLIFrameElement>(null);
  // Sección a la que hay que llevar la vista previa cuando la página nueva avise que está lista
  const irAPendiente = useRef<IdSeccion | null>(null);
  const borradorAvisado = useRef(false);

  // ---------------------------------------------------------------------
  // Lo publicado (con token: el service worker nunca responde con una copia)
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
  const ultimo = useRef({ vistaBorrador, seccion });
  useEffect(() => {
    ultimo.current = { vistaBorrador, seccion };
  });

  // El borrador se manda COMPLETO en cada cambio (reemplaza al anterior)
  useEffect(() => {
    enviarAlIframe(iframe.current?.contentWindow, { tipo: 'pier-editor:borrador', bloques: vistaBorrador });
  }, [vistaBorrador]);

  useEffect(() => {
    enviarAlIframe(iframe.current?.contentWindow, { tipo: 'pier-editor:resaltar', seccion });
  }, [seccion]);

  useEffect(() => {
    const alMensaje = (evento: MessageEvent) => {
      const destino = iframe.current?.contentWindow;
      const mensaje = leerMensajeAlPadre(evento, destino);
      if (!mensaje) return;
      if (mensaje.tipo === 'pier-editor:lista') {
        // Llega en cada montaje de la página: se le repite todo lo que debe saber
        enviarAlIframe(destino, { tipo: 'pier-editor:borrador', bloques: ultimo.current.vistaBorrador });
        enviarAlIframe(destino, { tipo: 'pier-editor:resaltar', seccion: ultimo.current.seccion });
        if (irAPendiente.current) {
          enviarAlIframe(destino, { tipo: 'pier-editor:ir-a', seccion: irAPendiente.current });
          irAPendiente.current = null;
        }
        setVistaLista(true);
      } else if (mensaje.tipo === 'pier-editor:editar') {
        if (esIdSeccion(mensaje.seccion)) {
          setSeccion(mensaje.seccion);
          setPanelVisible(true);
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
      setPanelVisible(true);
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
    if (!contenido || cambiados.length === 0 || publicando) return;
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
  const estiloAviso = aviso ? ESTILO_AVISO[aviso.tono] : null;

  return (
    <div className="flex h-[calc(100dvh-7rem)] min-h-[32rem] flex-col gap-3">
      <h2 className="sr-only">Editor del sitio</h2>
      <BarraEditor
        pagina={pagina}
        marcas={marcas}
        alElegirPagina={elegirPagina}
        dispositivo={dispositivo}
        alCambiarDispositivo={setDispositivo}
        estado={estado}
        hayCambios={hayCambios}
        publicando={publicando}
        puedePublicar={contenido !== null && hayCambios}
        alDescartar={() => setConfirmarDescarte(true)}
        alPublicar={() => void publicar()}
        panelVisible={panelVisible}
        alAlternarPanel={() => setPanelVisible((visible) => !visible)}
      />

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
          {/* Centrado con márgenes, no con translate: la animación de entrada usa transform */}
          {aviso && estiloAviso && (
            <div
              role={aviso.tono === 'error' ? 'alert' : 'status'}
              className={`absolute inset-x-4 bottom-4 z-30 mx-auto flex max-w-[34rem] items-start gap-3 rounded-xl border px-4 py-3 shadow-lg anim-aparicion ${estiloAviso.clase}`}
            >
              <estiloAviso.Icono size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
              <p className="min-w-0 flex-1 text-sm font-medium">{aviso.texto}</p>
              <button
                type="button"
                onClick={() => setAviso(null)}
                aria-label="Cerrar aviso"
                className="-mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg opacity-70 hover:bg-black/5 hover:opacity-100"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {panelVisible && (
          <PanelEditor
            className="absolute inset-y-0 right-0 z-20 w-full max-w-[26rem] shadow-2xl xl:static xl:z-auto xl:w-[26rem] xl:shrink-0 xl:shadow-sm"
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
            alOcultar={() => setPanelVisible(false)}
            alActualizar={actualizar}
            alDeshacerSeccion={deshacerSeccion}
          />
        )}
      </div>

      {confirmarDescarte && (
        <DialogoEditor
          icono={Trash2}
          peligro
          titulo={`¿Descartar ${contarCambios(cambiados.length)}?`}
          descripcion="Se borran los cambios sin publicar de todas las páginas. Lo que ya está publicado no cambia."
          textoConfirmar="Descartar cambios"
          alConfirmar={descartar}
          alCancelar={() => setConfirmarDescarte(false)}
        />
      )}
      {salida.destino && (
        <DialogoEditor
          icono={LogOut}
          titulo={`Tienes ${contarCambios(cambiados.length)} sin publicar`}
          descripcion="Se quedan guardados en este equipo como borrador, pero el sitio no los mostrará hasta que los publiques."
          textoConfirmar="Salir sin publicar"
          textoCancelar="Seguir editando"
          alConfirmar={salida.confirmar}
          alCancelar={salida.cancelar}
        />
      )}
    </div>
  );
};

export default EditorSitio;
