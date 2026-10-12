import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mensajeErrorFeed } from '../../../cliente/feed/api';
import type { MedioEntrada, PublicacionAdmin, PublicacionEntrada, TipoMedio } from '../../../cliente/feed/tipos';
import { firmarVideo, subirImagen, verificarVideo } from './apiPublicaciones';
import {
  MAX_MEDIOS,
  MAX_TEXTO,
  MAX_VIDEOS,
  clasificar,
  contarCaracteres,
  conTipo,
  leerDuracionVideo,
  problemaArchivo,
  problemaDuracion,
} from './archivos';
import { publicIdDeUrl, subirVideoCloudinary } from './cloudinary';

// Estado del compositor de publicaciones: texto, fotos y videos con su
// subida, orden y límites (10 medios, 3 videos).
//
// Cada archivo se ve de inmediato con una vista local y se sube en
// segundo plano: las fotos al backend (POST /medios/imagen) y los videos
// directo a Cloudinary con la firma del backend, que después los verifica.
// Fotos y videos suben cada uno en su fila, de uno en uno: varios archivos
// pesados a la vez se estorban en la red de la sucursal, y un video largo
// no detiene a las fotos.

export type EstadoMedio = 'en_cola' | 'subiendo' | 'procesando' | 'listo' | 'error';

export interface MedioCompositor {
  /** Identificador local (no es el id de la base): llave estable al reordenar */
  id: number;
  tipo: TipoMedio;
  nombre: string;
  /** Lo que se muestra: la vista local (blob:) de lo que se subió en esta pantalla, o la URL de Cloudinary si ya estaba publicado */
  vista: string;
  /** Solo videos ya verificados: cuadro inicial en jpg */
  poster: string | null;
  estado: EstadoMedio;
  /** 0-100 mientras sube un video; null en fotos (fetch no informa el avance) */
  progreso: number | null;
  mensaje: string | null;
  /** Lo que se manda al publicar; existe cuando el archivo ya está en Cloudinary */
  medio: MedioEntrada | null;
}

interface Registro {
  archivo: File;
  control: AbortController;
}

let consecutivo = 0;
const nuevoId = (): number => {
  consecutivo += 1;
  return consecutivo;
};

const ocupado = (m: MedioCompositor) => m.estado === 'en_cola' || m.estado === 'subiendo' || m.estado === 'procesando';

/** Lo que distingue el contenido para saber si cambió (texto y medios en orden) */
const huella = (texto: string, medios: string[]): string => JSON.stringify([texto, medios]);

export function useCompositor() {
  const [texto, setTexto] = useState('');
  const [medios, setMedios] = useState<MedioCompositor[]>([]);
  const [editando, setEditando] = useState<PublicacionAdmin | null>(null);
  const [rechazos, setRechazos] = useState<string[]>([]);

  // Copia síncrona de la lista: el cupo y las subidas en segundo plano la
  // consultan sin esperar a que React vuelva a pintar
  const mediosRef = useRef<MedioCompositor[]>([]);
  const registros = useRef(new Map<number, Registro>());
  const vistasLocales = useRef(new Set<string>());
  const filas = useRef<Record<TipoMedio, Promise<void>>>({ imagen: Promise.resolve(), video: Promise.resolve() });

  const cambiarMedios = useCallback((cambio: (lista: MedioCompositor[]) => MedioCompositor[]) => {
    mediosRef.current = cambio(mediosRef.current);
    setMedios(mediosRef.current);
  }, []);

  const actualizar = useCallback(
    (id: number, cambios: Partial<MedioCompositor>) => {
      cambiarMedios((lista) => lista.map((m) => (m.id === id ? { ...m, ...cambios } : m)));
    },
    [cambiarMedios],
  );

  /** Cancela la subida del medio (si sigue en curso) y libera su vista local */
  const soltar = useCallback((id: number) => {
    const registro = registros.current.get(id);
    if (registro) {
      registro.control.abort();
      registros.current.delete(id);
    }
    const medio = mediosRef.current.find((m) => m.id === id);
    if (medio && vistasLocales.current.has(medio.vista)) {
      URL.revokeObjectURL(medio.vista);
      vistasLocales.current.delete(medio.vista);
    }
  }, []);

  const quitar = useCallback(
    (id: number) => {
      soltar(id);
      cambiarMedios((lista) => lista.filter((m) => m.id !== id));
    },
    [soltar, cambiarMedios],
  );

  const subir = useCallback(
    async (id: number) => {
      const registro = registros.current.get(id);
      const item = mediosRef.current.find((m) => m.id === id);
      if (!registro || !item || registro.control.signal.aborted) return;
      const { archivo, control } = registro;
      const senal = control.signal;
      try {
        let medio: MedioEntrada;
        if (item.tipo === 'imagen') {
          actualizar(id, { estado: 'subiendo', progreso: null, mensaje: null });
          const { imagen } = await subirImagen(conTipo(archivo), senal);
          medio = {
            tipo: 'imagen',
            url: imagen.url,
            public_id: imagen.public_id,
            ancho: imagen.ancho,
            alto: imagen.alto,
            duracion: null,
            poster_url: null,
          };
        } else {
          actualizar(id, { estado: 'subiendo', progreso: 0, mensaje: null });
          // La duración se revisa antes de gastar datos en subirlo
          const segundos = await leerDuracionVideo(item.vista);
          if (senal.aborted) return;
          const problema = segundos === null ? null : problemaDuracion(item.nombre, segundos);
          if (problema) {
            quitar(id);
            setRechazos((lista) => [...lista, problema]);
            return;
          }
          const firma = await firmarVideo(senal);
          const publicId = await subirVideoCloudinary(
            archivo,
            firma,
            (porcentaje) => actualizar(id, porcentaje >= 100 ? { estado: 'procesando', progreso: 100 } : { progreso: porcentaje }),
            senal,
          );
          // Cloudinary ya lo tiene; falta que el backend revise carpeta, peso y duración
          actualizar(id, { estado: 'procesando', progreso: 100 });
          medio = (await verificarVideo(publicId, senal)).video;
        }
        if (senal.aborted || !registros.current.has(id)) return;
        registros.current.delete(id);
        if (medio.tipo === 'imagen') {
          // La foto ya se ve desde Cloudinary, igual que la verá el cliente
          // (y así se ven también las HEIC que el navegador no sabe mostrar)
          if (vistasLocales.current.delete(item.vista)) URL.revokeObjectURL(item.vista);
          actualizar(id, { estado: 'listo', progreso: null, mensaje: null, vista: medio.url, medio });
        } else {
          // El video sigue con su vista local: Cloudinary puede tardar en preparar la versión para web
          actualizar(id, { estado: 'listo', progreso: null, mensaje: null, poster: medio.poster_url, medio });
        }
      } catch (error) {
        if (senal.aborted) return;
        actualizar(id, { estado: 'error', progreso: null, mensaje: mensajeErrorFeed(error) });
      }
    },
    [actualizar, quitar],
  );

  const encolar = useCallback(
    (id: number, tipo: TipoMedio) => {
      // subir() nunca rechaza: un archivo que falla no detiene a los siguientes
      filas.current[tipo] = filas.current[tipo].then(() => subir(id));
    },
    [subir],
  );

  /** Revisa formato, peso y cupo; agrega los que caben y los pone en su fila de subida */
  const agregarArchivos = useCallback(
    (archivos: File[]) => {
      const problemas: string[] = [];
      const nuevos: MedioCompositor[] = [];
      let total = mediosRef.current.length;
      let videos = mediosRef.current.filter((m) => m.tipo === 'video').length;
      let sinCupo = 0;
      let videosSinCupo = 0;

      for (const archivo of archivos) {
        const tipo = clasificar(archivo);
        const problema = problemaArchivo(archivo, tipo);
        if (problema || !tipo) {
          if (problema) problemas.push(problema);
          continue;
        }
        if (total >= MAX_MEDIOS) {
          sinCupo += 1;
          continue;
        }
        if (tipo === 'video' && videos >= MAX_VIDEOS) {
          videosSinCupo += 1;
          continue;
        }
        const vista = URL.createObjectURL(archivo);
        vistasLocales.current.add(vista);
        const id = nuevoId();
        registros.current.set(id, { archivo, control: new AbortController() });
        nuevos.push({
          id,
          tipo,
          nombre: archivo.name,
          vista,
          poster: null,
          estado: 'en_cola',
          progreso: tipo === 'video' ? 0 : null,
          mensaje: null,
          medio: null,
        });
        total += 1;
        if (tipo === 'video') videos += 1;
      }

      if (sinCupo > 0) {
        problemas.push(
          `${sinCupo === 1 ? 'Un archivo ya no cupo' : `${sinCupo} archivos ya no cupieron`}: una publicación lleva hasta ${MAX_MEDIOS} fotos y videos.`,
        );
      }
      if (videosSinCupo > 0) {
        problemas.push(
          `${videosSinCupo === 1 ? 'Un video ya no cupo' : `${videosSinCupo} videos ya no cupieron`}: una publicación lleva hasta ${MAX_VIDEOS} videos.`,
        );
      }
      setRechazos(problemas);
      if (nuevos.length > 0) {
        cambiarMedios((lista) => [...lista, ...nuevos]);
        nuevos.forEach((m) => encolar(m.id, m.tipo));
      }
    },
    [cambiarMedios, encolar],
  );

  const reintentar = useCallback(
    (id: number) => {
      const item = mediosRef.current.find((m) => m.id === id);
      if (!item || !registros.current.has(id)) return;
      actualizar(id, { estado: 'en_cola', progreso: item.tipo === 'video' ? 0 : null, mensaje: null });
      encolar(id, item.tipo);
    },
    [actualizar, encolar],
  );

  /** Cambia un medio de lugar: -1 lo adelanta, 1 lo atrasa */
  const mover = useCallback(
    (id: number, paso: -1 | 1) => {
      cambiarMedios((lista) => {
        const i = lista.findIndex((m) => m.id === id);
        const j = i + paso;
        if (i < 0 || j < 0 || j >= lista.length) return lista;
        const copia = [...lista];
        [copia[i], copia[j]] = [copia[j], copia[i]];
        return copia;
      });
    },
    [cambiarMedios],
  );

  /** Deja el compositor en blanco: cancela subidas y libera las vistas locales */
  const vaciar = useCallback(() => {
    registros.current.forEach((r) => r.control.abort());
    registros.current.clear();
    vistasLocales.current.forEach((url) => URL.revokeObjectURL(url));
    vistasLocales.current.clear();
    cambiarMedios(() => []);
    setTexto('');
    setEditando(null);
    setRechazos([]);
  }, [cambiarMedios]);

  /** Carga una publicación existente para editarla */
  const editar = useCallback(
    (publicacion: PublicacionAdmin) => {
      vaciar();
      cambiarMedios(() =>
        publicacion.medios.map(
          (m): MedioCompositor => ({
            id: nuevoId(),
            tipo: m.tipo,
            nombre: m.tipo === 'imagen' ? 'foto publicada' : 'video publicado',
            vista: m.url,
            poster: m.poster_url,
            estado: 'listo',
            progreso: null,
            mensaje: null,
            // La lista no trae el public_id: se deduce de la URL. De todos
            // modos, para un medio que la publicación ya tenía (misma URL y
            // tipo) el backend conserva el public_id que guardó.
            medio: {
              tipo: m.tipo,
              url: m.url,
              public_id: publicIdDeUrl(m.url) ?? '',
              ancho: m.ancho,
              alto: m.alto,
              duracion: m.duracion,
              poster_url: m.poster_url,
            },
          }),
        ),
      );
      setTexto(publicacion.texto ?? '');
      setEditando(publicacion);
    },
    [vaciar, cambiarMedios],
  );

  // Al salir de la pantalla: cancelar lo que se esté subiendo y liberar las vistas locales
  useEffect(() => {
    const abiertos = registros.current;
    const vistas = vistasLocales.current;
    return () => {
      abiertos.forEach((r) => r.control.abort());
      abiertos.clear();
      vistas.forEach((url) => URL.revokeObjectURL(url));
      vistas.clear();
    };
  }, []);

  const descartarRechazos = useCallback(() => setRechazos([]), []);

  const textoLimpio = texto.trim();
  const caracteres = contarCaracteres(texto);
  const pendientes = medios.filter(ocupado).length;
  const fallidos = medios.filter((m) => m.estado === 'error').length;
  const videos = medios.filter((m) => m.tipo === 'video').length;

  const entrada = useMemo<PublicacionEntrada>(
    () => ({ texto: textoLimpio || null, medios: medios.flatMap((m) => (m.medio ? [m.medio] : [])) }),
    [textoLimpio, medios],
  );

  const original = editando
    ? huella((editando.texto ?? '').trim(), editando.medios.map((m) => m.url))
    : huella('', []);
  const hayCambios = huella(textoLimpio, medios.map((m) => m.medio?.url ?? `local-${m.id}`)) !== original;

  /** Por qué todavía no se puede publicar (o guardar), o null si ya se puede */
  let impedimento: string | null = null;
  if (pendientes > 0) impedimento = 'Espera a que terminen de subir las fotos y videos.';
  else if (fallidos > 0) impedimento = 'Quita o vuelve a intentar los archivos que no se subieron.';
  else if (!entrada.texto && entrada.medios.length === 0) impedimento = 'Escribe algo o agrega fotos o videos.';
  else if (caracteres > MAX_TEXTO) impedimento = `El texto pasa de ${MAX_TEXTO.toLocaleString('es-MX')} caracteres: recórtalo un poco.`;
  else if (editando && !hayCambios) impedimento = 'Aún no cambias nada de la publicación.';

  return {
    texto,
    escribir: setTexto,
    textoLimpio,
    caracteres,
    medios,
    editando,
    rechazos,
    descartarRechazos,
    agregarArchivos,
    quitar,
    mover,
    reintentar,
    editar,
    vaciar,
    entrada,
    pendientes,
    videos,
    hayCambios,
    impedimento,
  };
}

export type Compositor = ReturnType<typeof useCompositor>;
