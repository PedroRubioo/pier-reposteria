// =====================================================================
// Mensajes entre la app y el service worker (Diseno_PWA.md §2.8).
// Lo importan la app y el service worker: solo tipos, constantes y
// validadores sin APIs del navegador.
// =====================================================================
import type { UserRole } from '../types/user';

export type MensajeAlSw =
  | { type: 'SKIP_WAITING' } // existente (workbox-window y LimiteErrores.tsx:38)
  | { type: 'PIER_SESION'; usuarioId: number; rol: UserRole } // login, arranque con sesión, controllerchange
  | { type: 'PIER_SESION_CERRADA' } // logout y arranque sin sesión
  | { type: 'PIER_COLA_REENVIAR' } // evento online, arranque en línea y cierre de sesión
  | { type: 'PIER_ESTADO' }; // con MessageChannel: responde por event.ports[0]

export interface EstadoModulos {
  version: string;
  rol: UserRole;
  total: number;
  listos: number;
  fallidos: number;
  terminado: boolean;
}

export interface RechazoCola {
  id: string;
  descripcion: string;
  motivo: string;
  status: number;
}

export interface EstadoCola {
  pendientes: number;
  enviados: string[];
  rechazados: RechazoCola[];
  descartados: number;
  vencidos: number;
}

export type MensajeDelSw =
  | ({ type: 'PIER_MODULOS' } & EstadoModulos) // a todas las ventanas
  | { type: 'PIER_DATOS'; url: string; origen: 'copia' | 'red'; guardadoEn: number | null } // solo a quien pidió
  | { type: 'PIER_ESPERA'; url: string; esperando: boolean } // solo a quien pidió (§2.4)
  | ({ type: 'PIER_COLA' } & EstadoCola) // a todas las ventanas
  | {
      type: 'PIER_ESTADO_RESPUESTA';
      version: string;
      sesion: { usuarioId: number; rol: UserRole } | null;
      modulos: EstadoModulos | null;
      cola: { pendientes: number };
      ultimoEnvio: EstadoCola | null;
    };

export type CodigoSinConexion =
  | 'SIN_CONEXION_SIN_COPIA'
  | 'SIN_CONEXION_PRIVADO'
  | 'SIN_CONEXION_SENSIBLE'
  | 'SIN_CONEXION_SESION'
  | 'SIN_CONEXION_ACCION';

export interface RespuestaEncolada {
  success: true;
  encolado: true;
  codigo: 'ENCOLADO';
  id_envio: string;
  message: string;
  me_encanta?: boolean;
}

export const CABECERA_GUARDADO = 'X-Pier-Guardado';
export const CABECERA_SIN_CONEXION = 'X-Pier-Sin-Conexion';

const ROLES: readonly UserRole[] = ['cliente', 'empleado', 'repartidor', 'gerencia', 'direccion_general', 'hornos', 'decoracion'];

/** true si el dato es uno de los roles de la app */
export const esRolUsuario = (dato: unknown): dato is UserRole =>
  typeof dato === 'string' && ROLES.some((rol) => rol === dato);

const esObjeto = (dato: unknown): dato is Record<string, unknown> =>
  typeof dato === 'object' && dato !== null && !Array.isArray(dato);

const esConteo = (dato: unknown): dato is number => typeof dato === 'number' && Number.isInteger(dato) && dato >= 0;

const esTexto = (dato: unknown): dato is string => typeof dato === 'string';

/** Array.isArray deja los elementos como any: aquí se revisan como unknown */
const esListaDe = <T>(dato: unknown, esElemento: (elemento: unknown) => elemento is T): dato is T[] =>
  Array.isArray(dato) && (dato as unknown[]).every(esElemento);

const esIdUsuario = (dato: unknown): dato is number => typeof dato === 'number' && Number.isInteger(dato) && dato > 0;

const esSesion = (dato: unknown): dato is { usuarioId: number; rol: UserRole } =>
  esObjeto(dato) && esIdUsuario(dato.usuarioId) && esRolUsuario(dato.rol);

const esEstadoModulos = (dato: unknown): dato is EstadoModulos =>
  esObjeto(dato) &&
  typeof dato.version === 'string' &&
  esRolUsuario(dato.rol) &&
  esConteo(dato.total) &&
  esConteo(dato.listos) &&
  esConteo(dato.fallidos) &&
  typeof dato.terminado === 'boolean';

const esRechazoCola = (dato: unknown): dato is RechazoCola =>
  esObjeto(dato) &&
  typeof dato.id === 'string' &&
  typeof dato.descripcion === 'string' &&
  typeof dato.motivo === 'string' &&
  typeof dato.status === 'number';

const esEstadoCola = (dato: unknown): dato is EstadoCola =>
  esObjeto(dato) &&
  esConteo(dato.pendientes) &&
  esListaDe(dato.enviados, esTexto) &&
  esListaDe(dato.rechazados, esRechazoCola) &&
  esConteo(dato.descartados) &&
  esConteo(dato.vencidos);

/** Valida forma y tipos de un mensaje de la app al service worker */
export function esMensajeAlSw(dato: unknown): dato is MensajeAlSw {
  if (!esObjeto(dato)) return false;
  switch (dato.type) {
    case 'SKIP_WAITING':
    case 'PIER_SESION_CERRADA':
    case 'PIER_COLA_REENVIAR':
    case 'PIER_ESTADO':
      return true;
    case 'PIER_SESION':
      return esIdUsuario(dato.usuarioId) && esRolUsuario(dato.rol);
    default:
      return false;
  }
}

/** Valida forma y tipos de un mensaje del service worker a la app */
export function esMensajeDelSw(dato: unknown): dato is MensajeDelSw {
  if (!esObjeto(dato)) return false;
  switch (dato.type) {
    case 'PIER_MODULOS':
      return esEstadoModulos(dato);
    case 'PIER_DATOS':
      return (
        typeof dato.url === 'string' &&
        (dato.origen === 'copia' || dato.origen === 'red') &&
        (dato.guardadoEn === null || typeof dato.guardadoEn === 'number')
      );
    case 'PIER_ESPERA':
      return typeof dato.url === 'string' && typeof dato.esperando === 'boolean';
    case 'PIER_COLA':
      return esEstadoCola(dato);
    case 'PIER_ESTADO_RESPUESTA':
      return (
        typeof dato.version === 'string' &&
        (dato.sesion === null || esSesion(dato.sesion)) &&
        (dato.modulos === null || esEstadoModulos(dato.modulos)) &&
        esObjeto(dato.cola) &&
        esConteo(dato.cola.pendientes) &&
        (dato.ultimoEnvio === null || esEstadoCola(dato.ultimoEnvio))
      );
    default:
      return false;
  }
}

/** true si la respuesta es el 202 del service worker: la acción quedó en la cola (§2.4) */
export function esRespuestaEncolada(dato: unknown): dato is RespuestaEncolada {
  return (
    esObjeto(dato) &&
    dato.success === true &&
    dato.encolado === true &&
    dato.codigo === 'ENCOLADO' &&
    typeof dato.id_envio === 'string' &&
    typeof dato.message === 'string' &&
    (dato.me_encanta === undefined || typeof dato.me_encanta === 'boolean')
  );
}
