import { useCallback, useEffect, useRef, useState } from 'react';
import { Newspaper, PencilLine, Trash2 } from 'lucide-react';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { mensajeErrorFeed } from '../../cliente/feed/api';
import type { PublicacionAdmin } from '../../cliente/feed/tipos';
import {
  crearPublicacion,
  editarPublicacion,
  eliminarPublicacion,
  listarPublicaciones,
} from '../componentes/publicaciones/apiPublicaciones';
import type { EstadoPublicacion } from '../componentes/publicaciones/apiPublicaciones';
import Compositor from '../componentes/publicaciones/Compositor';
import { extracto, fechaHora } from '../componentes/publicaciones/formato';
import ListaPublicaciones from '../componentes/publicaciones/ListaPublicaciones';
import ModalConfirmacion from '../componentes/publicaciones/ModalConfirmacion';
import ModalModeracion from '../componentes/publicaciones/ModalModeracion';
import RegionAvisos from '../componentes/publicaciones/RegionAvisos';
import { useAvisos } from '../componentes/publicaciones/useAvisos';
import { useCompositor } from '../componentes/publicaciones/useCompositor';
import VistaPrevia from '../componentes/publicaciones/VistaPrevia';

// Publicaciones del inicio del cliente (Diseno_Feed_Inicio.md §3,
// "Personal"). Empleado, gerencia y dirección escriben aquí lo que sus
// clientes ven al entrar: texto, fotos y videos, con una vista previa igual
// a la tarjeta del feed. Debajo, lo ya publicado con sus métricas, para
// editarlo, eliminarlo o moderar sus comentarios. La misma página se monta
// en /empleado, /gerencia y /direccion.

/**
 * A dónde va el foco tras una acción: al texto (empezar a editar), al
 * título del compositor (tras publicar: el botón que tenía el foco queda
 * deshabilitado) o al título de la lista (la tarjeta eliminada ya no existe).
 */
type DestinoFoco = 'texto' | 'compositor' | 'lista';

const GestionPublicaciones = () => {
  const { aviso, mostrar, cerrar } = useAvisos();
  const compositor = useCompositor();
  const { editando, hayCambios, vaciar, editar } = compositor;
  const areaTexto = useRef<HTMLTextAreaElement>(null);
  const zonaCompositor = useRef<HTMLDivElement>(null);
  const tituloCompositor = useRef<HTMLHeadingElement>(null);
  const tituloLista = useRef<HTMLHeadingElement>(null);

  const [estado, setEstado] = useState<EstadoPublicacion>('publicada');
  const [publicaciones, setPublicaciones] = useState<PublicacionAdmin[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [aEliminar, setAEliminar] = useState<PublicacionAdmin | null>(null);
  const [eliminando, setEliminando] = useState(false);
  const [moderando, setModerando] = useState<PublicacionAdmin | null>(null);
  /** Confirmación pendiente para descartar lo escrito: para editar otra (o null: solo cancelar) */
  const [descarte, setDescarte] = useState<{ siguiente: PublicacionAdmin | null } | null>(null);
  /** Pedido de foco (un objeto nuevo en cada pedido, aunque se repita el destino) */
  const [foco, setFoco] = useState<{ destino: DestinoFoco } | null>(null);

  // La respuesta más nueva gana: una lista que llega tarde (de la otra
  // pestaña del control o de un refresco anterior) se descarta
  const turno = useRef(0);
  /** De qué pestaña es la lista que se ve (para no tomar como vacía una que nunca cargó) */
  const listaDe = useRef<EstadoPublicacion | null>(null);
  const montaje = useRef<AbortController | null>(null);
  const moderacionConCambios = useRef(false);

  useEffect(() => {
    const control = new AbortController();
    montaje.current = control;
    return () => control.abort();
  }, []);

  const cargar = useCallback(
    async (silencioso = false) => {
      const mio = ++turno.current;
      if (!silencioso) {
        setCargando(true);
        setError(null);
      }
      try {
        const datos = await listarPublicaciones(estado, montaje.current?.signal);
        if (mio !== turno.current) return;
        setPublicaciones(datos.publicaciones);
        listaDe.current = estado;
        setError(null);
      } catch (e) {
        if (mio !== turno.current || montaje.current?.signal.aborted) return;
        // En un refresco silencioso se conserva la última lista buena
        if (!silencioso || listaDe.current !== estado) setError(mensajeErrorFeed(e));
      } finally {
        if (mio === turno.current) setCargando(false);
      }
    },
    [estado],
  );

  useEffect(() => {
    void cargar();
  }, [cargar]);

  // Corazones y comentarios llegan solos: la lista se refresca cada minuto
  useAutoRefresh(() => cargar(true), 60000);

  // Cerrar o recargar la pestaña con algo sin publicar: el navegador pregunta antes
  useEffect(() => {
    if (!hayCambios) return;
    const preguntar = (evento: BeforeUnloadEvent) => evento.preventDefault();
    window.addEventListener('beforeunload', preguntar);
    return () => window.removeEventListener('beforeunload', preguntar);
  }, [hayCambios]);

  // El foco se mueve en un efecto y no en el momento: así va después de que
  // el diálogo que se cerró devuelva el foco al botón que lo abrió (React
  // limpia los efectos que se desmontan antes de correr los nuevos)
  useEffect(() => {
    if (!foco) return;
    if (foco.destino === 'texto') {
      const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      zonaCompositor.current?.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' });
      areaTexto.current?.focus({ preventScroll: true });
    } else if (foco.destino === 'compositor') {
      tituloCompositor.current?.focus({ preventScroll: true });
    } else {
      tituloLista.current?.focus();
    }
  }, [foco]);

  const publicar = async () => {
    if (guardando || compositor.impedimento) return;
    setGuardando(true);
    try {
      if (editando) {
        const { publicacion } = await editarPublicacion(editando.id, compositor.entrada);
        setPublicaciones((lista) => lista.map((p) => (p.id === publicacion.id ? publicacion : p)));
        mostrar('Cambios guardados: tus clientes ya ven la publicación actualizada.', 'exito');
      } else {
        const { publicacion } = await crearPublicacion(compositor.entrada);
        if (estado === 'publicada') setPublicaciones((lista) => [publicacion, ...lista.filter((p) => p.id !== publicacion.id)]);
        mostrar('¡Publicado! Ya aparece hasta arriba del inicio de tus clientes.', 'exito');
      }
      vaciar();
      setFoco({ destino: 'compositor' });
      void cargar(true);
    } catch (e) {
      mostrar(mensajeErrorFeed(e), 'error');
    } finally {
      setGuardando(false);
    }
  };

  const empezarEdicion = (publicacion: PublicacionAdmin) => {
    editar(publicacion);
    setFoco({ destino: 'texto' });
  };

  // Lo que se lleva escrito no se pierde sin preguntar (ni lo que se está guardando)
  const pedirEdicion = (publicacion: PublicacionAdmin) => {
    if (guardando) return;
    if (hayCambios) setDescarte({ siguiente: publicacion });
    else empezarEdicion(publicacion);
  };

  const cancelarEdicion = () => {
    if (hayCambios) setDescarte({ siguiente: null });
    else vaciar();
  };

  const confirmarDescarte = () => {
    const siguiente = descarte?.siguiente ?? null;
    setDescarte(null);
    if (siguiente) empezarEdicion(siguiente);
    else vaciar();
  };

  const confirmarEliminar = async () => {
    if (!aEliminar || eliminando) return;
    const objetivo = aEliminar;
    setEliminando(true);
    try {
      await eliminarPublicacion(objetivo.id);
      setPublicaciones((lista) => lista.filter((p) => p.id !== objetivo.id));
      if (editando?.id === objetivo.id) vaciar();
      setAEliminar(null);
      mostrar('Publicación eliminada: ya no aparece en el inicio de tus clientes.', 'exito');
      setFoco({ destino: 'lista' });
      void cargar(true);
    } catch (e) {
      mostrar(mensajeErrorFeed(e), 'error');
    } finally {
      setEliminando(false);
    }
  };

  const cerrarModeracion = () => {
    setModerando(null);
    if (moderacionConCambios.current) {
      moderacionConCambios.current = false;
      void cargar(true);
    }
  };

  const cambiarEstado = (siguiente: EstadoPublicacion) => {
    if (siguiente === estado) return;
    // Esqueleto desde el primer cuadro: la lista anterior no debe parecer la nueva
    setCargando(true);
    setPublicaciones([]);
    setEstado(siguiente);
  };

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Publicaciones del inicio"
        subtitulo="Lo que tus clientes ven al entrar a Pier: novedades, fotos y videos, con sus corazones y comentarios"
        icono={Newspaper}
      />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div ref={zonaCompositor} className="min-w-0 scroll-mt-6 anim-aparicion">
          <Compositor
            compositor={compositor}
            guardando={guardando}
            onPublicar={() => void publicar()}
            onCancelarEdicion={cancelarEdicion}
            areaTexto={areaTexto}
            tituloRef={tituloCompositor}
          />
        </div>

        {/* En pantalla ancha la vista previa acompaña al compositor mientras se desplaza */}
        <div className="min-w-0 anim-aparicion xl:sticky xl:top-6 xl:max-h-[calc(100vh-3rem)] xl:overflow-y-auto xl:pb-1">
          <VistaPrevia texto={compositor.textoLimpio || null} medios={compositor.medios} editando={editando} />
        </div>
      </div>

      <ListaPublicaciones
        estado={estado}
        onCambiarEstado={cambiarEstado}
        publicaciones={publicaciones}
        cargando={cargando}
        error={error}
        onReintentar={() => void cargar()}
        editandoId={editando?.id ?? null}
        onModerar={setModerando}
        onEditar={pedirEdicion}
        onEliminar={setAEliminar}
        tituloRef={tituloLista}
      />

      {moderando && (
        <ModalModeracion
          publicacion={moderando}
          onCerrar={cerrarModeracion}
          avisar={mostrar}
          onCambio={() => {
            moderacionConCambios.current = true;
          }}
        />
      )}

      {aEliminar && (
        <ModalConfirmacion
          titulo="¿Eliminar esta publicación?"
          icono={Trash2}
          tono="peligro"
          descripcion={
            <>
              <span className="block font-medium text-gray-600">
                {extracto(aEliminar.texto) || `Publicación del ${fechaHora(aEliminar.created_at)}`}
              </span>
              <span className="mt-2 block">
                Dejará de verse en el inicio de tus clientes. Sus corazones y comentarios se guardan y la encuentras en
                «Eliminadas».
              </span>
              {editando?.id === aEliminar.id && (
                <span className="mt-2 block font-medium text-amber-700">La estás editando: lo que cambiaste se descarta.</span>
              )}
            </>
          }
          textoConfirmar="Sí, eliminar"
          textoProcesando="Eliminando…"
          procesando={eliminando}
          onConfirmar={() => void confirmarEliminar()}
          onCerrar={() => setAEliminar(null)}
        />
      )}

      {descarte && (
        <ModalConfirmacion
          titulo={descarte.siguiente ? '¿Descartar lo que llevas para editar otra?' : '¿Descartar los cambios?'}
          icono={PencilLine}
          tono="aviso"
          descripcion={
            editando
              ? 'Lo que cambiaste en la publicación que estás editando no se ha guardado y se va a perder.'
              : 'Lo que escribiste y los archivos que agregaste todavía no se publican y se van a perder.'
          }
          textoConfirmar="Descartar"
          textoCancelar="Seguir escribiendo"
          onConfirmar={confirmarDescarte}
          onCerrar={() => setDescarte(null)}
        />
      )}

      <RegionAvisos aviso={aviso} onCerrar={cerrar} />
    </div>
  );
};

export default GestionPublicaciones;
