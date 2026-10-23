// =====================================================================
// Estado de la PWA dentro de la app (Diseno_PWA.md §3.3)
//
// Almacén externo (useSyncExternalStore) con lo que el service worker le
// avisa a esta ventana:
//  - PIER_DATOS: si cada dato de la pantalla llegó de la red o de una copia
//    guardada, y desde cuándo es esa copia;
//  - PIER_ESPERA: peticiones que llevan más de 10 s sin respuesta;
//  - PIER_COLA: cambios pendientes de enviar y el resultado de cada envío;
//  - PIER_MODULOS: avance del guardado de las pantallas del rol.
//
// Al cargarse el módulo escucha al service worker, pide PIER_ESTADO (el
// resumen del último envío, por si la app estaba cerrada cuando se mandó) y,
// con conexión, pide reenviar la cola; también cada vez que vuelve la
// conexión (evento online).
// =====================================================================

import { useSyncExternalStore } from 'react';
import { esMensajeDelSw } from './protocolo';
import type { EstadoCola, EstadoModulos, MensajeAlSw, MensajeDelSw, RechazoCola } from './protocolo';

export interface EstadoPwa {
  /** url → guardadoEn (epoch ms) si llegó de una copia; null si después llegó de la red. Solo la pantalla actual */
  copias: ReadonlyMap<string, number | null>;
  /** url con más de 10 s sin respuesta (PIER_ESPERA) */
  esperas: ReadonlySet<string>;
  /**
   * `pendientes` es lo que hay ahora en la cola. `enviados`, `rechazados`,
   * `descartados` y `vencidos` son los avisos que todavía no se quitan de la
   * pantalla. `ultimoEnvioMostrado`: ya se tomó en cuenta el resumen guardado
   * del último envío (PIER_ESTADO al arrancar).
   */
  cola: EstadoCola & { ultimoEnvioMostrado: boolean };
  modulos: EstadoModulos | null;
  precargaPublicaLista: boolean;
  /** enviarPendientesAntesDeSalir en curso */
  saliendo: { pendientes: number } | null;
}

export type RespuestaEstadoSw = Extract<MensajeDelSw, { type: 'PIER_ESTADO_RESPUESTA' }>;

/** Tope de la espera del cierre de sesión: Render dormido tarda de 30 a 60 s en despertar */
const ESPERA_MAXIMA_SALIDA = 60_000;
/** Respuesta de PIER_ESTADO; si el service worker no contesta, se sigue sin él */
const ESPERA_ESTADO_SW = 3000;

const ESTADO_INICIAL: EstadoPwa = {
  copias: new Map(),
  esperas: new Set(),
  cola: { pendientes: 0, enviados: [], rechazados: [], descartados: 0, vencidos: 0, ultimoEnvioMostrado: false },
  modulos: null,
  precargaPublicaLista: false,
  saliendo: null,
};

let estado: EstadoPwa = ESTADO_INICIAL;
const suscriptores = new Set<() => void>();
const oyentesEnvios = new Set<(ids: string[]) => void>();
let terminarSalida: (() => void) | null = null;

function cambiar(cambios: Partial<EstadoPwa>): void {
  estado = { ...estado, ...cambios };
  suscriptores.forEach((avisar) => avisar());
}

const suscribir = (avisar: () => void) => {
  suscriptores.add(avisar);
  return () => {
    suscriptores.delete(avisar);
  };
};

const leerEstado = (): EstadoPwa => estado;

const hayCopiaEnPantalla = (): boolean => {
  for (const guardadoEn of estado.copias.values()) {
    if (guardadoEn !== null) return true;
  }
  return false;
};

// Los hooks se llaman use… para que la regla de los hooks los revise por
// dentro; hacia fuera se exportan con los nombres del contrato
function useEstadoPwa(): EstadoPwa {
  return useSyncExternalStore(suscribir, leerEstado, leerEstado);
}

function useVistaDesdeCopia(): boolean {
  return useSyncExternalStore(suscribir, hayCopiaEnPantalla, hayCopiaEnPantalla);
}

/** Todo el estado de la PWA (hook: llámalo en el cuerpo de un componente) */
export const usarEstadoPwa: () => EstadoPwa = useEstadoPwa;

/** true si algún dato de la pantalla actual vino de una copia guardada (hook) */
export const usarVistaDesdeCopia: () => boolean = useVistaDesdeCopia;

/** Al cambiar de ruta: las copias y esperas de la pantalla anterior ya no cuentan */
export function reiniciarCopias(): void {
  if (estado.copias.size === 0 && estado.esperas.size === 0) return;
  cambiar({ copias: new Map(), esperas: new Set() });
}

/**
 * Avisa con los ids (`id_envio` de la respuesta 202) de los envíos de la cola
 * que ya terminaron: los que llegaron al servidor y los que este rechazó.
 * Devuelve la función para dejar de escuchar.
 */
export function escucharEnviosCompletados(alEnviar: (ids: string[]) => void): () => void {
  oyentesEnvios.add(alEnviar);
  return () => {
    oyentesEnvios.delete(alEnviar);
  };
}

/** Botón «Salir sin enviarlos»: el cierre de sesión sigue sin esperar la cola */
export function salirSinEnviar(): void {
  terminarSalida?.();
}

// ---------------------------------------------------------------------
// Fecha de una copia: «hoy a las 14:32», «ayer a las 9:05» o
// «22 oct. a las 14:32», siempre en la hora del negocio
// ---------------------------------------------------------------------

const MESES = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.'] as const;
const PARTES_FECHA = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Mexico_City',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hourCycle: 'h23',
});

interface FechaLocal {
  anio: number;
  mes: number;
  dia: number;
  hora: number;
  minuto: number;
}

function fechaEnMexico(ms: number): FechaLocal {
  const valores = new Map<string, number>();
  for (const parte of PARTES_FECHA.formatToParts(new Date(ms))) {
    if (parte.type !== 'literal') valores.set(parte.type, Number(parte.value));
  }
  return {
    anio: valores.get('year') ?? 0,
    mes: valores.get('month') ?? 1,
    dia: valores.get('day') ?? 1,
    hora: valores.get('hour') ?? 0,
    minuto: valores.get('minute') ?? 0,
  };
}

const numeroDeDia = (fecha: FechaLocal): number => Date.UTC(fecha.anio, fecha.mes - 1, fecha.dia) / 86_400_000;

export function formatearGuardado(ms: number): string {
  const fecha = fechaEnMexico(ms);
  const hoy = fechaEnMexico(Date.now());
  const hora = `${fecha.hora}:${String(fecha.minuto).padStart(2, '0')}`;
  const diferencia = numeroDeDia(hoy) - numeroDeDia(fecha);
  if (diferencia === 0) return `hoy a las ${hora}`;
  if (diferencia === 1) return `ayer a las ${hora}`;
  const mes = MESES[fecha.mes - 1] ?? '';
  const anio = fecha.anio === hoy.anio ? '' : ` de ${fecha.anio}`;
  return `${fecha.dia} ${mes}${anio} a las ${hora}`;
}

// ---------------------------------------------------------------------
// Comunicación con el service worker (también la usan sesion.ts,
// precargaPublica.ts y los avisos)
// ---------------------------------------------------------------------

export const hayServiceWorker = (): boolean => typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

/** El service worker activo de la app, o null si todavía no hay */
async function destinoSw(): Promise<ServiceWorker | null> {
  if (!hayServiceWorker()) return null;
  try {
    const registro = await navigator.serviceWorker.getRegistration();
    return registro?.active ?? navigator.serviceWorker.controller ?? null;
  } catch {
    return navigator.serviceWorker.controller ?? null;
  }
}

/** Manda un mensaje al service worker activo. false si no hay a quién mandarlo */
export async function enviarAlSw(mensaje: MensajeAlSw): Promise<boolean> {
  const destino = await destinoSw();
  if (!destino) return false;
  try {
    destino.postMessage(mensaje);
    return true;
  } catch {
    return false;
  }
}

/** PIER_ESTADO por MessageChannel. null si no hay service worker o no contesta a tiempo */
export async function pedirEstadoSw(): Promise<RespuestaEstadoSw | null> {
  const destino = await destinoSw();
  if (!destino) return null;
  return new Promise<RespuestaEstadoSw | null>((resolver) => {
    const canal = new MessageChannel();
    let temporizador = 0;
    const terminar = (respuesta: RespuestaEstadoSw | null) => {
      window.clearTimeout(temporizador);
      canal.port1.onmessage = null;
      canal.port1.close();
      resolver(respuesta);
    };
    canal.port1.onmessage = (evento: MessageEvent) => {
      const datos: unknown = evento.data;
      terminar(esMensajeDelSw(datos) && datos.type === 'PIER_ESTADO_RESPUESTA' ? datos : null);
    };
    temporizador = window.setTimeout(() => terminar(null), ESPERA_ESTADO_SW);
    try {
      const mensaje: MensajeAlSw = { type: 'PIER_ESTADO' };
      destino.postMessage(mensaje, [canal.port2]);
    } catch {
      terminar(null);
    }
  });
}

/** Pide reenviar la cola (evento online, arranque con conexión y cierre de sesión) */
export function pedirReenvioCola(): void {
  void enviarAlSw({ type: 'PIER_COLA_REENVIAR' });
}

// ---------------------------------------------------------------------
// Cambios que hacen los demás archivos de la PWA
// ---------------------------------------------------------------------

/** precargaPublica.ts: el catálogo y las páginas del sitio ya quedaron guardados */
export function marcarPrecargaPublicaLista(): void {
  if (!estado.precargaPublicaLista) cambiar({ precargaPublicaLista: true });
}

/**
 * sesion.ts (enviarPendientesAntesDeSalir): muestra «Enviando N cambios antes
 * de cerrar sesión…» y espera el PIER_COLA del reenvío, el botón «Salir sin
 * enviarlos» o 60 s, lo que pase primero.
 */
export function esperarEnvioAntesDeSalir(pendientes: number): Promise<void> {
  terminarSalida?.();
  return new Promise<void>((resolver) => {
    let temporizador = 0;
    const terminar = () => {
      window.clearTimeout(temporizador);
      if (terminarSalida === terminar) terminarSalida = null;
      cambiar({ saliendo: null });
      resolver();
    };
    terminarSalida = terminar;
    temporizador = window.setTimeout(terminar, ESPERA_MAXIMA_SALIDA);
    cambiar({ saliendo: { pendientes } });
  });
}

/** IndicadorConexion: quita el aviso «Se enviaron N cambios pendientes» */
export function quitarAvisoEnviados(): void {
  if (estado.cola.enviados.length > 0) cambiar({ cola: { ...estado.cola, enviados: [] } });
}

/** IndicadorConexion: quita el aviso «Se descartaron N cambios…» */
export function quitarAvisoDescartados(): void {
  if (estado.cola.descartados > 0) cambiar({ cola: { ...estado.cola, descartados: 0 } });
}

/** IndicadorConexion: «Cerrar» en la tarjeta de un rechazo */
export function cerrarRechazo(id: string): void {
  const rechazados = estado.cola.rechazados.filter((rechazo) => rechazo.id !== id);
  if (rechazados.length !== estado.cola.rechazados.length) cambiar({ cola: { ...estado.cola, rechazados } });
}

/** IndicadorConexion: «Cerrar» en la tarjeta de los vencidos */
export function cerrarVencidos(): void {
  if (estado.cola.vencidos > 0) cambiar({ cola: { ...estado.cola, vencidos: 0 } });
}

// ---------------------------------------------------------------------
// Mensajes del service worker
// ---------------------------------------------------------------------

const hayAlgoQueAvisar = (resumen: EstadoCola): boolean =>
  resumen.enviados.length > 0 || resumen.rechazados.length > 0 || resumen.descartados > 0 || resumen.vencidos > 0;

/**
 * Suma un resumen de la cola a los avisos en pantalla. `pendientesActuales`:
 * lo que queda en la cola ahora (el resumen guardado del último envío trae
 * los pendientes de aquel momento, no los de ahora).
 */
function incorporarCola(resumen: EstadoCola, pendientesActuales: number): void {
  // Las listas solo cambian si llegó algo nuevo: así los avisos que ya están
  // en pantalla no reinician su tiempo con cada aviso de pendientes
  const nuevosEnviados = resumen.enviados.filter((id) => !estado.cola.enviados.includes(id));
  const enviados = nuevosEnviados.length > 0 ? [...estado.cola.enviados, ...nuevosEnviados] : estado.cola.enviados;
  const nuevosRechazos = resumen.rechazados.filter(
    (rechazo) => !estado.cola.rechazados.some((previo) => previo.id === rechazo.id),
  );
  const rechazados: RechazoCola[] =
    nuevosRechazos.length > 0 ? [...estado.cola.rechazados, ...nuevosRechazos] : estado.cola.rechazados;
  cambiar({
    cola: {
      ...estado.cola,
      pendientes: Math.max(0, pendientesActuales),
      enviados,
      rechazados,
      descartados: estado.cola.descartados + Math.max(0, resumen.descartados),
      vencidos: estado.cola.vencidos + Math.max(0, resumen.vencidos),
    },
  });

  const completados = [...resumen.enviados, ...resumen.rechazados.map((rechazo) => rechazo.id)];
  if (completados.length > 0) {
    oyentesEnvios.forEach((alEnviar) => {
      try {
        alEnviar(completados);
      } catch (error) {
        console.error('Error al avisar de un envío completado:', error);
      }
    });
  }
}

function alMensajeDelSw(evento: MessageEvent): void {
  const datos: unknown = evento.data;
  if (!esMensajeDelSw(datos)) return;

  switch (datos.type) {
    case 'PIER_DATOS': {
      const esCopia = datos.origen === 'copia' && datos.guardadoEn !== null;
      const cambios: Partial<EstadoPwa> = {};
      if (estado.esperas.has(datos.url)) {
        const esperas = new Set(estado.esperas);
        esperas.delete(datos.url);
        cambios.esperas = esperas;
      }
      // Lo que llega de la red solo importa si antes esa misma url llegó de una copia
      if (esCopia || estado.copias.has(datos.url)) {
        const copias = new Map(estado.copias);
        copias.set(datos.url, esCopia ? datos.guardadoEn : null);
        cambios.copias = copias;
      }
      if (cambios.esperas || cambios.copias) cambiar(cambios);
      return;
    }
    case 'PIER_ESPERA': {
      if (datos.esperando === estado.esperas.has(datos.url)) return;
      const esperas = new Set(estado.esperas);
      if (datos.esperando) esperas.add(datos.url);
      else esperas.delete(datos.url);
      cambiar({ esperas });
      return;
    }
    case 'PIER_MODULOS':
      cambiar({
        modulos: {
          version: datos.version,
          rol: datos.rol,
          total: datos.total,
          listos: datos.listos,
          fallidos: datos.fallidos,
          terminado: datos.terminado,
        },
      });
      return;
    case 'PIER_COLA': {
      const resumen: EstadoCola = {
        pendientes: datos.pendientes,
        enviados: datos.enviados,
        rechazados: datos.rechazados,
        descartados: datos.descartados,
        vencidos: datos.vencidos,
      };
      incorporarCola(resumen, datos.pendientes);
      // El cierre de sesión esperaba justo este resultado del reenvío
      terminarSalida?.();
      return;
    }
    case 'PIER_ESTADO_RESPUESTA':
      // Solo llega por el MessageChannel de pedirEstadoSw
      return;
  }
}

/** Arranque: resumen del último envío y, después, el reenvío de la cola si hay conexión */
async function arrancar(): Promise<void> {
  try {
    await navigator.serviceWorker.ready;
  } catch {
    return;
  }
  // El service worker entrega el resumen guardado una sola vez (lo borra al responder)
  const respuesta = await pedirEstadoSw();
  if (respuesta) {
    if (respuesta.modulos && !estado.modulos) cambiar({ modulos: respuesta.modulos });
    if (respuesta.ultimoEnvio && hayAlgoQueAvisar(respuesta.ultimoEnvio)) {
      incorporarCola(respuesta.ultimoEnvio, respuesta.cola.pendientes);
    } else {
      cambiar({ cola: { ...estado.cola, pendientes: Math.max(0, respuesta.cola.pendientes) } });
    }
  }
  cambiar({ cola: { ...estado.cola, ultimoEnvioMostrado: true } });
  // Se pide después de leer el resumen guardado: así el envío de este
  // arranque no se cuenta dos veces (en vivo y como «último envío»)
  if (navigator.onLine) pedirReenvioCola();
}

if (hayServiceWorker()) {
  navigator.serviceWorker.addEventListener('message', alMensajeDelSw);
  window.addEventListener('online', pedirReenvioCola);
  void arrancar();
}
