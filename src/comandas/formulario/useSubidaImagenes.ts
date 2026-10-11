import { useCallback, useEffect, useRef, useState } from 'react';
import { mensajeError, pedir } from '../api';
import { conTipo } from './imagenes';
import type { ImagenForm } from './modelo';

// Subida de imágenes de referencia a POST /api/comandas/imagenes.
//
// Cada archivo se ve de inmediato con una vista previa local y se sube uno
// por uno (en la red de la sucursal varias fotos de 10 MB a la vez se
// estorban). Cuando termina, la imagen pasa al formulario con su URL de
// Cloudinary; si falla, queda marcada para reintentar o quitar.

interface RespuestaImagen {
  success: true;
  imagen: { url: string; public_id: string };
}

export interface SubidaPendiente {
  id: string;
  nombre: string;
  /** URL local (blob:) para la vista previa mientras se sube */
  vista: string;
  estado: 'en_cola' | 'subiendo' | 'error';
  mensaje: string | null;
}

interface Registro {
  archivo: File;
  vista: string;
}

let consecutivo = 0;

export function useSubidaImagenes(alSubir: (imagen: ImagenForm) => void) {
  const [pendientes, setPendientes] = useState<SubidaPendiente[]>([]);
  const registros = useRef(new Map<string, Registro>());
  const controlador = useRef<AbortController | null>(null);
  const alSubirRef = useRef(alSubir);

  useEffect(() => {
    alSubirRef.current = alSubir;
  });

  // Al salir de la pantalla: cancelar lo que se esté subiendo y liberar las vistas previas
  useEffect(() => {
    const control = new AbortController();
    controlador.current = control;
    const abiertos = registros.current;
    return () => {
      control.abort();
      abiertos.forEach((r) => URL.revokeObjectURL(r.vista));
      abiertos.clear();
    };
  }, []);

  const actualizar = useCallback((id: string, cambios: Pick<SubidaPendiente, 'estado' | 'mensaje'>) => {
    setPendientes((lista) => lista.map((p) => (p.id === id ? { ...p, ...cambios } : p)));
  }, []);

  const descartar = useCallback((id: string) => {
    const registro = registros.current.get(id);
    if (registro) {
      URL.revokeObjectURL(registro.vista);
      registros.current.delete(id);
    }
    setPendientes((lista) => lista.filter((p) => p.id !== id));
  }, []);

  const subir = useCallback(
    async (id: string) => {
      const registro = registros.current.get(id);
      const senal = controlador.current?.signal;
      if (!registro || !senal || senal.aborted) return;
      actualizar(id, { estado: 'subiendo', mensaje: null });
      try {
        const formulario = new FormData();
        formulario.append('imagen', conTipo(registro.archivo));
        const respuesta = await pedir<RespuestaImagen>('/imagenes', { metodo: 'POST', formulario, signal: senal });
        if (!registros.current.has(id)) return; // la quitaron mientras subía
        alSubirRef.current({ url: respuesta.imagen.url, public_id: respuesta.imagen.public_id });
        descartar(id);
      } catch (error) {
        if (senal.aborted) return;
        actualizar(id, { estado: 'error', mensaje: mensajeError(error) });
      }
    },
    [actualizar, descartar],
  );

  /** Agrega archivos ya revisados (tipo, tamaño y cupo) y los sube en orden */
  const agregar = useCallback(
    async (archivos: File[]) => {
      const lote: SubidaPendiente[] = archivos.map((archivo) => {
        consecutivo += 1;
        const id = `img${Date.now().toString(36)}${consecutivo.toString(36)}`;
        const vista = URL.createObjectURL(archivo);
        registros.current.set(id, { archivo, vista });
        return { id, nombre: archivo.name, vista, estado: 'en_cola', mensaje: null };
      });
      setPendientes((lista) => [...lista, ...lote]);
      for (const p of lote) await subir(p.id);
    },
    [subir],
  );

  const reintentar = useCallback((id: string) => {
    void subir(id);
  }, [subir]);

  return {
    pendientes,
    agregar,
    reintentar,
    descartar,
    /** En cola o subiendo */
    subiendo: pendientes.filter((p) => p.estado !== 'error').length,
    fallidas: pendientes.filter((p) => p.estado === 'error').length,
  };
}
