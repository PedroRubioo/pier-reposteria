// =====================================================================
// Clasificación de la API para el service worker y la app
// (Diseno_PWA.md §2.2). Lo importan la app (pedirApi decide si manda el
// token) y el service worker (qué se guarda, dónde y con qué espera), así
// que solo usa APIs presentes en ventana y en worker.
//
// Las rutas públicas se verificaron en el backend: no tienen verifyToken
// ni leen req.user en el GET (productosRoutes.js, resenasRoutes.js,
// promocionesRoutes.js:40, recomendacionesRoutes.js:15,
// configuracionRoutes.js:25-28, contenidoRoutes.js:135 y
// zonasEnvioRoutes.js:63).
//
// Regla de fallar cerrado: todo GET con token que no esté en estas listas
// es una consulta en vivo y nunca se guarda (/api/configuracion sin
// sección, que trae credenciales, /api/backups/*, /api/seguridad-bd/*,
// /api/monitoreo/*, /api/sistema/*, /api/simulador/* y cualquier ruta
// nueva).
// =====================================================================
import type { UserRole } from '../types/user';

/** Públicas de uso diario: caché pier-api-publica-v2 (sin tope de entradas) */
export const API_PUBLICA_NUCLEO: readonly RegExp[] = [
  /^\/api\/contenido$/,
  /^\/api\/configuracion\/(personalizacion|contenido|general|inicio|contacto|faq|nosotros|legales|promociones)$/,
  /^\/api\/productos$/, // ?incluir_inactivos=true nunca va a una caché compartida
  /^\/api\/productos-destacados$/,
  /^\/api\/categorias$/,
  /^\/api\/filtros$/,
  /^\/api\/resenas\/destacadas$/,
  /^\/api\/zonas-envio\/colonias$/,
];

/** Públicas por producto: caché pier-api-detalles (con tope) */
export const API_PUBLICA_DETALLE: readonly RegExp[] = [
  /^\/api\/productos\/\d+$/,
  /^\/api\/resenas\/producto\/\d+$/,
  /^\/api\/recomendaciones\/\d+$/,
  /^\/api\/categoria-opciones\/\d+$/,
];

export const PROMOCIONES_ACTIVAS = /^\/api\/promociones\/activas$/;

/** Se guarda solo si el id es el del token */
export const USUARIO_POR_ID = /^\/api\/usuarios\/(\d+)$/;

/** Avisos de la campana: son los de quien pide, para TODOS los roles (decisión del coordinador:
 *  se guardan en la caché de esa persona; nunca se ven desde otra cuenta) */
export const NOTIFICACIONES = /^\/api\/notificaciones$/;
export const ROLES_CON_AVISOS_PROPIOS: readonly UserRole[] = [
  'cliente', 'empleado', 'gerencia', 'direccion_general', 'repartidor', 'hornos', 'decoracion',
];

/** Lo que edita un panel: con token, por usuario y SIN tiempo límite (con red, nunca una copia).
 *  Además, todo lo público (NUCLEO, DETALLE, PROMOCIONES_ACTIVAS) que llega con token */
export const PROPIAS_EDITOR: readonly RegExp[] = [
  /^\/api\/promociones$/, /^\/api\/zonas-envio$/, /^\/api\/publicaciones$/,
  /^\/api\/comandas\/(catalogo|opciones)$/,
  /^\/api\/fechas-especiales$/, // la edita PrediccionDemanda.tsx:279 y :300
];

/** Lo que solo se lee: con token, por usuario y con 8 s de tiempo límite. Lo suyo o sin datos personales */
export const GUARDABLE_POR_USUARIO: readonly RegExp[] = [
  // Cliente (los avisos van aparte: NOTIFICACIONES)
  /^\/api\/carrito$/, /^\/api\/carrito\/count$/,
  /^\/api\/favoritos$/, /^\/api\/favoritos\/ids$/,
  /^\/api\/direcciones$/,
  /^\/api\/pedidos\/mis-pedidos$/, /^\/api\/pedidos\/productos-comprados$/,
  /^\/api\/reembolsos\/mis-reembolsos$/, /^\/api\/quejas\/mis-quejas$/,
  /^\/api\/resenas\/mis-resenas$/, /^\/api\/resenas\/mis-utiles$/,
  /^\/api\/publicaciones\/(feed|promociones|sugerencias)$/,
  /^\/api\/publicaciones\/\d+\/comentarios$/, // contenido publicado
  // Personal: cifras (ningún dato personal)
  /^\/api\/turno\/resumen$/, // solo conteos (turnoRoutes.js:112-128)
  /^\/api\/reportes\/resumen$/, // agregados (utils/ventasReportes.js:238-264)
  /^\/api\/demanda\/(mes|dia)$/, /^\/api\/demanda-no-atendida$/,
  /^\/api\/entregas\/disponibilidad$/, // la del propio repartidor
  // Personal: lo que su pantalla muestra para trabajar (DECISIÓN DEL COORDINADOR, ver el
  // aviso al inicio del contrato): se guarda SOLO en la caché de quien lo pidió, se borra al
  // cerrar sesión, al entrar otra persona y a los 7 días, y nunca se sirve con un JWT vencido
  /^\/api\/pedidos$/, /^\/api\/pedidos\/\d+$/, /^\/api\/pedidos\/riesgos$/,
  /^\/api\/entregas(\/.*)?$/,
  /^\/api\/comandas$/, /^\/api\/comandas\/\d+$/,
  /^\/api\/turno\/corte$/,
  /^\/api\/reportes\/(ventas|auditoria|actividad-equipo)$/,
  /^\/api\/contacto$/, /^\/api\/quejas$/, /^\/api\/reembolsos$/, /^\/api\/resenas$/, /^\/api\/reportes-contenido$/,
  /^\/api\/usuarios$/, /^\/api\/segmentos-clientes$/, /^\/api\/sorteos$/,
  /^\/api\/demanda\/plan$/,
  /^\/api\/notificaciones\/envios$/, /^\/api\/publicaciones\/\d+\/comentarios\/todos$/,
];

/** Ya no hay rutas de terceros que se nieguen a guardarse (decisión del coordinador); se conserva
 *  la constante vacía por si Pedro quiere volver a excluir alguna */
export const TERCEROS: readonly RegExp[] = [];

/** Nunca pasan por el service worker (autenticación, pagos, subidas, descargas) */
export const PASAN_DE_LARGO: readonly RegExp[] = [
  /^\/api\/auth\//, /^\/api\/oauth\//, /^\/api\/pagos\//, /^\/api\/upload\//,
  /^\/api\/contenido\/imagen$/, /^\/api\/comandas\/imagenes$/, /^\/api\/publicaciones\/medios\//,
  /^\/api\/backups\/download\//, /^\/api\/render-health$/,
];

export type ClaseGet =
  | 'publica-nucleo'
  | 'publica-detalle'
  | 'promociones'
  | 'propia'
  | 'propia-editor'
  | 'terceros'
  | 'en-vivo';

/** Lo que clasificarGet necesita del token (lo devuelve leerJwt, src/pwa/jwt.ts) */
export interface TokenClasificacion {
  usuarioId: number;
  rol: string;
}

const coincide = (lista: readonly RegExp[], ruta: string): boolean => lista.some((patron) => patron.test(ruta));

const esPublica = (pathname: string): boolean =>
  PROMOCIONES_ACTIVAS.test(pathname) || coincide(API_PUBLICA_NUCLEO, pathname) || coincide(API_PUBLICA_DETALLE, pathname);

/**
 * ruta = '/api/…?…' (también acepta una URL completa). Verdadero si la ruta
 * sin consulta es pública (NUCLEO, DETALLE o PROMOCIONES) y la consulta no
 * trae incluir_inactivos. La usa pedirApi para no mandar el token a lo público.
 */
export function esRutaApiPublica(ruta: string): boolean {
  let url: URL;
  try {
    url = new URL(ruta, 'http://pier.invalid');
  } catch {
    return false;
  }
  if (url.searchParams.has('incluir_inactivos')) return false;
  return esPublica(url.pathname);
}

/** true si la campana de ese rol se guarda en la caché de la persona */
export const esRolConAvisosPropios = (rol: string): boolean => ROLES_CON_AVISOS_PROPIOS.some((propio) => propio === rol);

/**
 * Clase de un GET de la API (§2.2). `token` es lo que devuelve leerJwt para
 * la cabecera Authorization de la petición, o null si no trae.
 */
export function clasificarGet(pathname: string, busqueda: URLSearchParams, token: TokenClasificacion | null): ClaseGet {
  if (!token) {
    if (busqueda.has('incluir_inactivos')) return 'en-vivo';
    if (PROMOCIONES_ACTIVAS.test(pathname)) return 'promociones';
    if (coincide(API_PUBLICA_NUCLEO, pathname)) return 'publica-nucleo';
    if (coincide(API_PUBLICA_DETALLE, pathname)) return 'publica-detalle';
    return 'en-vivo';
  }

  // 1. El perfil: solo el propio
  const perfil = USUARIO_POR_ID.exec(pathname);
  if (perfil) return Number(perfil[1]) === token.usuarioId ? 'propia' : 'terceros';

  // 2. La campana: la de quien pide, si su rol la guarda
  if (NOTIFICACIONES.test(pathname)) return esRolConAvisosPropios(token.rol) ? 'propia' : 'terceros';

  // 3. Lo público con token (cualquier consulta, también incluir_inactivos: va a la
  //    caché de esa persona, nunca a una compartida) y lo que edita un panel
  if (esPublica(pathname) || coincide(PROPIAS_EDITOR, pathname)) return 'propia-editor';

  // 4. Lo que solo se lee
  if (coincide(GUARDABLE_POR_USUARIO, pathname)) return 'propia';
  if (coincide(TERCEROS, pathname)) return 'terceros';
  return 'en-vivo';
}

/** Un envío que puede esperar en la cola de Background Sync (§2.7) */
export interface Encolable {
  metodo: 'POST' | 'PUT' | 'DELETE';
  ruta: RegExp;
  descripcion: string;
  /** true: estadística que la persona no ve (no se cuenta ni se avisa) */
  silencioso: boolean;
}

/** Las únicas operaciones idempotentes o inofensivas que se encolan sin conexión (§2.7) */
export const ENCOLABLES: readonly Encolable[] = [
  { metodo: 'POST', ruta: /^\/api\/favoritos\/\d+$/, descripcion: 'Guardar en favoritos', silencioso: false },
  { metodo: 'DELETE', ruta: /^\/api\/favoritos\/\d+$/, descripcion: 'Quitar de favoritos', silencioso: false },
  { metodo: 'PUT', ruta: /^\/api\/notificaciones\/\d+\/leer$/, descripcion: 'Marcar un aviso como leído', silencioso: false },
  { metodo: 'PUT', ruta: /^\/api\/notificaciones\/leer-todas$/, descripcion: 'Marcar todos los avisos como leídos', silencioso: false },
  { metodo: 'PUT', ruta: /^\/api\/publicaciones\/\d+\/corazon$/, descripcion: 'Me encanta en una publicación', silencioso: false },
  { metodo: 'DELETE', ruta: /^\/api\/publicaciones\/\d+\/corazon$/, descripcion: 'Quitar me encanta', silencioso: false },
  { metodo: 'POST', ruta: /^\/api\/publicaciones\/\d+\/comentarios$/, descripcion: 'Comentario en una publicación', silencioso: false },
  { metodo: 'POST', ruta: /^\/api\/contacto$/, descripcion: 'Mensaje de contacto', silencioso: false },
  { metodo: 'POST', ruta: /^\/api\/busquedas$/, descripcion: 'Búsqueda en el catálogo', silencioso: true },
  { metodo: 'POST', ruta: /^\/api\/clics-agotados$/, descripcion: 'Interés en un producto agotado', silencioso: true },
];

/** La operación encolable de ese método y ruta, o null */
export function buscarEncolable(metodo: string, pathname: string): Encolable | null {
  const metodoMayus = metodo.toUpperCase();
  return ENCOLABLES.find((encolable) => encolable.metodo === metodoMayus && encolable.ruta.test(pathname)) ?? null;
}

/** true si la ruta nunca debe pasar por el service worker */
export const pasaDeLargo = (pathname: string): boolean => coincide(PASAN_DE_LARGO, pathname);
