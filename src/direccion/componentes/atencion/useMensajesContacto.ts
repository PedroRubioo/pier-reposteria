import { useCallback, useEffect, useRef, useState } from 'react';
import { useAutoRefresh } from '../../../hooks/useAutoRefresh';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const SIN_CONEXION = 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
const ERROR_LISTA = 'No se pudieron cargar los mensajes.';

/** Mensaje del formulario «Envíanos un mensaje» del sitio o de la app (core.tblcontacto_mensajes) */
export interface MensajeContacto {
  id: number;
  nombre: string;
  email: string;
  /** 10 dígitos, o null si no dejó teléfono */
  telefono: string | null;
  /** Clave del tema ('pasteles', 'informacion_general'…), o null si no eligió */
  tipo_producto: string | null;
  mensaje: string;
  leido: boolean;
  created_at: string;
  /** Última respuesta mandada desde el panel; null si aún no se responde */
  respuesta?: string | null;
  respondido_por_nombre?: string | null;
  respondido_at?: string | null;
  /** Tiene cuenta de cliente con ese correo: la respuesta también le llega como aviso */
  tiene_cuenta?: boolean;
}

/** Por dónde le llegó la respuesta al cliente */
export interface EntregasRespuesta {
  correo: boolean;
  aviso: boolean;
}

interface RespuestaServidor {
  success?: boolean;
  message?: string;
}

const encabezados = (): HeadersInit => ({
  Authorization: `Bearer ${localStorage.getItem('pierreposteria_token') ?? ''}`,
});

/** Pide al backend y devuelve su respuesta; si falla, lanza un Error con el mensaje para la persona */
async function pedir<T extends RespuestaServidor>(ruta: string, opciones: RequestInit, porDefecto: string): Promise<T> {
  let respuesta: Response;
  try {
    const json: HeadersInit = opciones.body ? { 'Content-Type': 'application/json' } : {};
    respuesta = await fetch(`${API_URL}${ruta}`, { ...opciones, headers: { ...encabezados(), ...json } });
  } catch (error) {
    // Una petición cancelada (la página se cerró) no es un error de conexión
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new Error(SIN_CONEXION);
  }
  const datos = (await respuesta.json().catch(() => null)) as T | null;
  if (!respuesta.ok || !datos || datos.success !== true) throw new Error(datos?.message || porDefecto);
  return datos;
}

// Bandeja de mensajes de contacto (GET /api/contacto, PUT /api/contacto/:id/leer
// y POST /api/contacto/:id/responder).
// Vive en la página de Atención a clientes y no en la pestaña: así la
// pestaña Mensajes muestra cuántos hay sin leer aunque se vea otra.
export function useMensajesContacto() {
  const [mensajes, setMensajes] = useState<MensajeContacto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // La respuesta más nueva gana: una lista que llega tarde se descarta
  const turno = useRef(0);
  /** Ya hubo una lista buena (un refresco fallido la conserva) */
  const cargada = useRef(false);
  const montaje = useRef<AbortController | null>(null);

  useEffect(() => {
    const control = new AbortController();
    montaje.current = control;
    return () => control.abort();
  }, []);

  const cargar = useCallback(async (silencioso = false) => {
    const mio = ++turno.current;
    if (!silencioso) {
      setCargando(true);
      setError(null);
    }
    try {
      const datos = await pedir<RespuestaServidor & { mensajes: MensajeContacto[] }>(
        '/api/contacto',
        { signal: montaje.current?.signal },
        ERROR_LISTA,
      );
      if (mio !== turno.current) return;
      setMensajes(datos.mensajes);
      cargada.current = true;
      setError(null);
    } catch (e) {
      if (mio !== turno.current || montaje.current?.signal.aborted) return;
      if (!silencioso || !cargada.current) setError(e instanceof Error ? e.message : ERROR_LISTA);
    } finally {
      if (mio === turno.current) setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  // Los mensajes nuevos llegan solos, sin recargar la página
  useAutoRefresh(() => cargar(true), 60000);

  /** Marca el mensaje como leído; si el servidor falla, lanza el motivo */
  const marcarLeido = useCallback(
    async (id: number) => {
      await pedir<RespuestaServidor>(`/api/contacto/${id}/leer`, { method: 'PUT' }, 'No se pudo marcar el mensaje como leído.');
      setMensajes((lista) => lista.map((mensaje) => (mensaje.id === id ? { ...mensaje, leido: true } : mensaje)));
      // Una lista pedida antes de marcarlo llegaría con el mensaje sin leer: esta la reemplaza
      void cargar(true);
    },
    [cargar],
  );

  /**
   * Manda la respuesta desde el servidor (correo y, si tiene cuenta, aviso);
   * devuelve por dónde le llegó. Si no se pudo, lanza el motivo.
   */
  const responder = useCallback(
    async (id: number, texto: string): Promise<EntregasRespuesta> => {
      const datos = await pedir<RespuestaServidor & {
        mensaje: { respuesta: string; respondido_at: string };
        entregas: EntregasRespuesta;
      }>(
        `/api/contacto/${id}/responder`,
        { method: 'POST', body: JSON.stringify({ respuesta: texto }) },
        'No se pudo enviar la respuesta.',
      );
      setMensajes((lista) =>
        lista.map((mensaje) =>
          mensaje.id === id
            ? { ...mensaje, leido: true, respuesta: datos.mensaje.respuesta, respondido_at: datos.mensaje.respondido_at }
            : mensaje,
        ),
      );
      // Trae quién respondió y reemplaza una lista pedida antes de responder
      void cargar(true);
      return datos.entregas;
    },
    [cargar],
  );

  const recargar = useCallback(() => {
    void cargar();
  }, [cargar]);

  const sinLeer = mensajes.filter((mensaje) => !mensaje.leido).length;

  return { mensajes, cargando, error, sinLeer, recargar, marcarLeido, responder };
}
