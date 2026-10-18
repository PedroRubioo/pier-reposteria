import { useCallback, useEffect, useState } from 'react';
import { CATALOGO_TEMAS, temaPorFecha, temaPorId, TEMA_NORMAL } from '../../../temas/catalogo';
import type { Tema } from '../../../temas/catalogo';
import { esObjeto } from '../../../sitio/normalizar';

// Tema de temporada del sitio y de la app, dentro del Editor del sitio
// (Diseno_Panel_Direccion.md §3). Se guarda en las MISMAS claves de siempre,
// personalizacion.tema_activo y personalizacion.modo_auto, porque también
// las lee la app Flutter. Mientras el panel está abierto, la vista previa
// muestra la elección (mensaje 'pier-editor:tema', src/sitio/vistaPrevia.ts).

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const SIN_CONEXION = 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';

export interface AjusteTema {
  /** id del catálogo (src/temas/catalogo.ts): el tema elegido a mano */
  tema: string;
  /** true: cada día se usa el tema que marca el calendario */
  auto: boolean;
}

/** id del tema que se ve con este ajuste (en automático, el que marca el calendario) */
export const temaQueSeVe = (ajuste: AjusteTema, fecha: Date = new Date()): string =>
  ajuste.auto ? temaPorFecha(fecha).id : ajuste.tema;

/** ¿Cambia lo que se guarda? En automático el tema elegido a mano no cuenta */
const ajustesDistintos = (a: AjusteTema, b: AjusteTema): boolean => a.auto !== b.auto || (!a.auto && a.tema !== b.tema);

// ---------------------------------------------------------------------------
// Calendario
// ---------------------------------------------------------------------------

export interface CambioCalendario {
  tema: Tema;
  /** Primer día con ese tema */
  desde: Date;
  /** Días que faltan (1 = mañana) */
  dias: number;
}

/** El próximo día en que el modo automático vestiría otro tema (con las mismas prioridades del sitio) */
export function siguienteCambio(hoy: Date = new Date()): CambioCalendario | null {
  const actual = temaPorFecha(hoy).id;
  const dia = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  for (let n = 1; n <= 366; n += 1) {
    dia.setDate(dia.getDate() + 1);
    const tema = temaPorFecha(dia);
    if (tema.id !== actual) return { tema, desde: new Date(dia), dias: n };
  }
  return null;
}

const inicioTemporada = (t: Tema): number => (t.fechas ? t.fechas.desde.mes * 100 + t.fechas.desde.dia : 0);

/** Las temporadas en el orden del año (sin Pier Clásico, que cubre el resto) */
export const TEMAS_CALENDARIO: readonly Tema[] = CATALOGO_TEMAS.filter((t) => t.fechas).sort(
  (a, b) => inicioTemporada(a) - inicioTemporada(b),
);

/** Para elegir a mano: Pier Clásico primero y después las temporadas */
export const TEMAS_EN_ORDEN: readonly Tema[] = [TEMA_NORMAL, ...TEMAS_CALENDARIO];

// ---------------------------------------------------------------------------
// Servidor: GET /api/configuracion/personalizacion y PUT /api/configuracion
// ---------------------------------------------------------------------------

// Con token: así el service worker nunca responde con una copia guardada
const encabezados = () => ({
  Authorization: `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

// El backend guarda los valores como JSON: un texto puede llegar como 'navidad' o '"navidad"'
const leerTexto = (valor: unknown): string => (typeof valor === 'string' ? valor.replaceAll('"', '') : '');

async function leerAjuste(signal?: AbortSignal): Promise<AjusteTema> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}/api/configuracion/personalizacion`, { headers: encabezados(), signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(SIN_CONEXION);
  }
  if (!respuesta.ok) throw new Error(`El servidor no entregó el tema publicado (error ${respuesta.status}).`);
  const datos: unknown = await respuesta.json();
  const config = esObjeto(datos) && esObjeto(datos.config) ? datos.config : {};
  const id = leerTexto(config.tema_activo);
  return {
    tema: temaPorId(id) ? id : TEMA_NORMAL.id,
    auto: config.modo_auto === true || leerTexto(config.modo_auto) === 'true',
  };
}

async function guardarClave(clave: 'tema_activo' | 'modo_auto', valor: string | boolean): Promise<void> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}/api/configuracion`, {
      method: 'PUT',
      headers: encabezados(),
      body: JSON.stringify({ seccion: 'personalizacion', clave, valor }),
    });
  } catch {
    throw new Error(SIN_CONEXION);
  }
  if (respuesta.ok) return;
  if (respuesta.status === 401) throw new Error('Tu sesión terminó. Vuelve a iniciar sesión para aplicar el tema.');
  const datos: unknown = await respuesta.json().catch(() => null);
  const mensaje = esObjeto(datos) && typeof datos.message === 'string' ? datos.message : '';
  throw new Error(mensaje || `No se pudo guardar el tema (error ${respuesta.status}).`);
}

// ---------------------------------------------------------------------------
// Estado del panel
// ---------------------------------------------------------------------------

export function useTemaSitio() {
  /** Lo que tienen el sitio y la app (null mientras carga o si no se pudo leer) */
  const [guardado, setGuardado] = useState<AjusteTema | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  /** Lo que se está probando en el panel (null = sin cambios) */
  const [eleccion, setEleccion] = useState<AjusteTema | null>(null);
  const [aplicando, setAplicando] = useState(false);
  const [errorAplicar, setErrorAplicar] = useState<string | null>(null);
  /** Se aplicó en esta visita: la vista previa lo sigue mostrando aunque el sitio tarde en pedirlo */
  const [aplicadoAqui, setAplicadoAqui] = useState(false);

  const cargar = useCallback((signal?: AbortSignal) => {
    setErrorCarga(null);
    leerAjuste(signal)
      .then(setGuardado)
      .catch((error: unknown) => {
        if (signal?.aborted) return;
        setErrorCarga(error instanceof Error ? error.message : SIN_CONEXION);
      });
  }, []);

  useEffect(() => {
    const control = new AbortController();
    cargar(control.signal);
    return () => control.abort();
  }, [cargar]);

  const elegir = useCallback((ajuste: AjusteTema) => {
    setEleccion(ajuste);
    setErrorAplicar(null);
  }, []);

  const deshacer = useCallback(() => {
    setEleccion(null);
    setErrorAplicar(null);
  }, []);

  /** true si quedó todo guardado */
  const aplicar = useCallback(async (): Promise<boolean> => {
    if (!guardado || !eleccion || !ajustesDistintos(eleccion, guardado)) return false;
    setAplicando(true);
    setErrorAplicar(null);
    let base = guardado;
    try {
      // Primero el tema y luego el modo: quien lea entre los dos PUT nunca ve
      // "elegido a mano" con el tema anterior
      if (!eleccion.auto && eleccion.tema !== base.tema) {
        await guardarClave('tema_activo', eleccion.tema);
        base = { ...base, tema: eleccion.tema };
      }
      if (eleccion.auto !== base.auto) {
        await guardarClave('modo_auto', eleccion.auto);
        base = { ...base, auto: eleccion.auto };
      }
      setEleccion(null);
      return true;
    } catch (error) {
      setErrorAplicar(error instanceof Error ? error.message : SIN_CONEXION);
      return false;
    } finally {
      // Lo que sí alcanzó a guardarse queda como lo publicado
      if (base !== guardado) {
        setGuardado(base);
        setAplicadoAqui(true);
      }
      setAplicando(false);
    }
  }, [guardado, eleccion]);

  return {
    guardado,
    /** Lo que muestra el panel: la elección o, sin cambios, lo guardado */
    actual: eleccion ?? guardado,
    hayCambios: eleccion !== null && guardado !== null && ajustesDistintos(eleccion, guardado),
    cargando: guardado === null && errorCarga === null,
    errorCarga,
    aplicando,
    errorAplicar,
    aplicadoAqui,
    recargar: () => cargar(),
    elegir,
    deshacer,
    aplicar,
  };
}
